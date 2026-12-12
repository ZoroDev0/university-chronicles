package com.fraudring.api.ingestion.parser;

import com.fasterxml.jackson.core.JsonFactory;
import com.fasterxml.jackson.core.JsonParser;
import com.fasterxml.jackson.core.JsonToken;
import com.fasterxml.jackson.databind.ObjectMapper;

import java.io.BufferedInputStream;
import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Consumer;
import java.util.zip.GZIPInputStream;

/**
 * Memory-efficient streaming reader for CSV, CSV.GZ, TSV, JSONL, and JSON array/object
 * edge files. Streams records one-by-one into a {@link Consumer} without loading entire
 * source files into JVM heap.
 */
public final class StreamingTabularReader {

    private static final int MAX_SNIPPET_LEN = 480;
    private static final ObjectMapper MAPPER = new ObjectMapper();
    private static final JsonFactory JSON_FACTORY = MAPPER.getFactory();

    private StreamingTabularReader() {
    }

    public record InspectionResult(
            List<String> detectedColumns,
            boolean inferredHeader,
            List<Map<String, String>> sampleRows,
            List<String> extractedIsolatedNodes
    ) {
    }

    /**
     * Reads only the leading sample of a staged file (at most {@code sampleLimit} records)
     * to detect column names and produce preview rows without scanning multi-gigabyte files.
     */
    public static InspectionResult inspectSample(
            Path file,
            StreamingFormat format,
            char delimiter,
            Boolean explicitHasHeader,
            int sampleLimit
    ) throws IOException {
        List<String> columns = new ArrayList<>();
        List<Map<String, String>> samples = new ArrayList<>();
        List<String> isolatedNodes = new ArrayList<>();
        boolean[] inferredHeader = {explicitHasHeader != null ? explicitHasHeader : true};

        if (format == StreamingFormat.CSV || format == StreamingFormat.CSV_GZ || format == StreamingFormat.TSV) {
            char effectiveDelim = (format == StreamingFormat.TSV) ? '\t' : delimiter;
            try (BufferedReader reader = openTextReader(file, format == StreamingFormat.CSV_GZ)) {
                String firstLine = nextNonEmptyLine(reader);
                if (firstLine == null) {
                    return new InspectionResult(List.of(), false, List.of(), List.of());
                }
                List<String> firstFields = parseDelimitedLine(firstLine, effectiveDelim);
                boolean hasHeader = explicitHasHeader != null
                        ? explicitHasHeader
                        : looksLikeHeader(firstFields);
                inferredHeader[0] = hasHeader;

                if (hasHeader) {
                    for (String h : firstFields) {
                        columns.add(h.trim());
                    }
                } else {
                    for (int i = 0; i < firstFields.size(); i++) {
                        columns.add(String.valueOf(i));
                    }
                    samples.add(toNamedMap(columns, firstFields));
                }

                String line;
                while (samples.size() < sampleLimit && (line = reader.readLine()) != null) {
                    if (line.isBlank()) continue;
                    List<String> fields = parseDelimitedLine(line, effectiveDelim);
                    samples.add(toNamedMap(columns, fields));
                }
            }
            return new InspectionResult(columns, inferredHeader[0], samples, isolatedNodes);
        }

        // JSONL or JSON streaming sample
        Set<String> keySet = new LinkedHashSet<>();
        stream(file, format, delimiter, true, row -> {
            if (samples.size() < sampleLimit && !row.malformed()) {
                keySet.addAll(row.namedValues().keySet());
                samples.add(row.namedValues());
            }
        }, isolatedNodes::add, sampleLimit);
        columns.addAll(keySet);
        return new InspectionResult(columns, true, samples, isolatedNodes);
    }

    /**
     * Streams every record in {@code file} to {@code rowConsumer} in O(1) heap memory.
     * Optional {@code isolatedNodeConsumer} receives explicit node IDs when a JSON object
     * contains a top-level {@code "nodes"} array.
     */
    public static void stream(
            Path file,
            StreamingFormat format,
            char delimiter,
            boolean hasHeader,
            Consumer<ParsedRow> rowConsumer,
            Consumer<String> isolatedNodeConsumer
    ) throws IOException {
        stream(file, format, delimiter, hasHeader, rowConsumer, isolatedNodeConsumer, Long.MAX_VALUE);
    }

    private static void stream(
            Path file,
            StreamingFormat format,
            char delimiter,
            boolean hasHeader,
            Consumer<ParsedRow> rowConsumer,
            Consumer<String> isolatedNodeConsumer,
            long maxRecords
    ) throws IOException {
        switch (format) {
            case CSV, CSV_GZ, TSV -> {
                char effectiveDelim = (format == StreamingFormat.TSV) ? '\t' : delimiter;
                streamDelimited(file, format == StreamingFormat.CSV_GZ, effectiveDelim, hasHeader, rowConsumer, maxRecords);
            }
            case JSONL -> streamJsonLines(file, rowConsumer, maxRecords);
            case JSON -> streamJsonDocument(file, rowConsumer, isolatedNodeConsumer, maxRecords);
        }
    }

    private static void streamDelimited(
            Path file,
            boolean gzip,
            char delimiter,
            boolean hasHeader,
            Consumer<ParsedRow> rowConsumer,
            long maxRecords
    ) throws IOException {
        try (BufferedReader reader = openTextReader(file, gzip)) {
            List<String> headers = null;
            long lineNum = 0;
            long emitted = 0;
            String line;

            while ((line = reader.readLine()) != null) {
                lineNum++;
                if (line.isBlank()) {
                    continue;
                }
                List<String> fields = parseDelimitedLine(line, delimiter);
                if (hasHeader && headers == null) {
                    headers = fields.stream().map(String::trim).toList();
                    continue;
                }
                if (headers == null) {
                    List<String> syntheticHeaders = new ArrayList<>(fields.size());
                    for (int i = 0; i < fields.size(); i++) {
                        syntheticHeaders.add(String.valueOf(i));
                    }
                    headers = syntheticHeaders;
                }
                boolean malformed = fields.size() < 2;
                String reason = malformed ? "Expected at least 2 delimited columns, found " + fields.size() : null;
                Map<String, String> named = toNamedMap(headers, fields);
                rowConsumer.accept(new ParsedRow(
                        lineNum,
                        named,
                        fields,
                        truncate(line),
                        malformed,
                        reason
                ));
                emitted++;
                if (emitted >= maxRecords) {
                    break;
                }
            }
        }
    }

    private static void streamJsonLines(
            Path file,
            Consumer<ParsedRow> rowConsumer,
            long maxRecords
    ) throws IOException {
        try (BufferedReader reader = Files.newBufferedReader(file, StandardCharsets.UTF_8)) {
            long lineNum = 0;
            long emitted = 0;
            String line;
            while ((line = reader.readLine()) != null) {
                lineNum++;
                if (line.isBlank()) {
                    continue;
                }
                try {
                    @SuppressWarnings("unchecked")
                    Map<String, Object> obj = MAPPER.readValue(line, Map.class);
                    Map<String, String> flat = flattenObjectToStrings(obj);
                    rowConsumer.accept(new ParsedRow(lineNum, flat, List.of(), truncate(line), false, null));
                } catch (Exception ex) {
                    rowConsumer.accept(new ParsedRow(lineNum, Map.of(), List.of(), truncate(line), true,
                            "Invalid JSONL object: " + ex.getMessage()));
                }
                emitted++;
                if (emitted >= maxRecords) {
                    break;
                }
            }
        }
    }

    private static void streamJsonDocument(
            Path file,
            Consumer<ParsedRow> rowConsumer,
            Consumer<String> isolatedNodeConsumer,
            long maxRecords
    ) throws IOException {
        try (InputStream in = new BufferedInputStream(Files.newInputStream(file));
             JsonParser parser = JSON_FACTORY.createParser(in)) {

            JsonToken first = parser.nextToken();
            if (first == null) {
                return;
            }
            if (first == JsonToken.START_ARRAY) {
                streamJsonObjectArray(parser, rowConsumer, maxRecords);
            } else if (first == JsonToken.START_OBJECT) {
                while (parser.nextToken() != JsonToken.END_OBJECT) {
                    String fieldName = parser.currentName();
                    JsonToken valueToken = parser.nextToken();
                    if ("edges".equals(fieldName) && valueToken == JsonToken.START_ARRAY) {
                        streamJsonObjectArray(parser, rowConsumer, maxRecords);
                    } else if ("nodes".equals(fieldName) && valueToken == JsonToken.START_ARRAY) {
                        streamJsonNodesArray(parser, isolatedNodeConsumer);
                    } else {
                        parser.skipChildren();
                    }
                }
            } else {
                rowConsumer.accept(new ParsedRow(1, Map.of(), List.of(), "", true,
                        "JSON root must be an array of edge objects or an object containing 'edges' (and optional 'nodes')."));
            }
        } catch (com.fasterxml.jackson.core.JsonParseException ex) {
            rowConsumer.accept(new ParsedRow(1, Map.of(), List.of(), "", true,
                    "Malformed JSON stream: " + ex.getOriginalMessage()));
        }
    }

    private static void streamJsonNodesArray(JsonParser parser, Consumer<String> nodeConsumer) throws IOException {
        while (parser.nextToken() != JsonToken.END_ARRAY) {
            JsonToken tok = parser.currentToken();
            if (tok == JsonToken.VALUE_STRING || tok == JsonToken.VALUE_NUMBER_INT) {
                String val = parser.getValueAsString();
                if (nodeConsumer != null && val != null && !val.isBlank()) {
                    nodeConsumer.accept(val.trim());
                }
            } else if (tok == JsonToken.START_OBJECT) {
                @SuppressWarnings("unchecked")
                Map<String, Object> nodeObj = MAPPER.readValue(parser, Map.class);
                Object idVal = nodeObj.getOrDefault("id", nodeObj.getOrDefault("node_id", nodeObj.get("externalId")));
                if (nodeConsumer != null && idVal != null && !idVal.toString().isBlank()) {
                    nodeConsumer.accept(idVal.toString().trim());
                }
            } else {
                parser.skipChildren();
            }
        }
    }

    private static void streamJsonObjectArray(
            JsonParser parser,
            Consumer<ParsedRow> rowConsumer,
            long maxRecords
    ) throws IOException {
        long rowNum = 0;
        while (parser.nextToken() != JsonToken.END_ARRAY) {
            rowNum++;
            if (parser.currentToken() == JsonToken.START_OBJECT) {
                @SuppressWarnings("unchecked")
                Map<String, Object> obj = MAPPER.readValue(parser, Map.class);
                Map<String, String> flat = flattenObjectToStrings(obj);
                rowConsumer.accept(new ParsedRow(rowNum, flat, List.of(), truncate(obj.toString()), false, null));
            } else {
                String raw = parser.getValueAsString();
                parser.skipChildren();
                rowConsumer.accept(new ParsedRow(rowNum, Map.of(), List.of(), truncate(raw), true,
                        "Expected JSON object in edges array."));
            }
            if (rowNum >= maxRecords) {
                break;
            }
        }
    }

    private static BufferedReader openTextReader(Path file, boolean gzip) throws IOException {
        InputStream in = new BufferedInputStream(Files.newInputStream(file));
        if (gzip) {
            in = new GZIPInputStream(in);
        }
        return new BufferedReader(new InputStreamReader(in, StandardCharsets.UTF_8));
    }

    private static String nextNonEmptyLine(BufferedReader reader) throws IOException {
        String line;
        while ((line = reader.readLine()) != null) {
            if (!line.isBlank()) {
                return line;
            }
        }
        return null;
    }

    /**
     * RFC 4180 compliant single-line delimited field parser handling quoted fields and escaped quotes.
     */
    static List<String> parseDelimitedLine(String line, char delimiter) {
        List<String> fields = new ArrayList<>();
        StringBuilder current = new StringBuilder();
        boolean inQuotes = false;
        int len = line.length();
        for (int i = 0; i < len; i++) {
            char c = line.charAt(i);
            if (inQuotes) {
                if (c == '"') {
                    if (i + 1 < len && line.charAt(i + 1) == '"') {
                        current.append('"');
                        i++;
                    } else {
                        inQuotes = false;
                    }
                } else {
                    current.append(c);
                }
            } else {
                if (c == '"' && current.isEmpty()) {
                    inQuotes = true;
                } else if (c == delimiter) {
                    fields.add(current.toString().trim());
                    current.setLength(0);
                } else {
                    current.append(c);
                }
            }
        }
        fields.add(current.toString().trim());
        return fields;
    }

    private static boolean looksLikeHeader(List<String> fields) {
        if (fields.isEmpty()) return false;
        int numericCount = 0;
        for (String f : fields) {
            if (isNumeric(f)) numericCount++;
        }
        // Headerless numeric edge lists like SNAP ("6,2,4,1289241911.72836") are all numeric
        return numericCount < fields.size();
    }

    private static boolean isNumeric(String s) {
        if (s == null || s.isBlank()) return false;
        try {
            Double.parseDouble(s.trim());
            return true;
        } catch (NumberFormatException ex) {
            return false;
        }
    }

    private static Map<String, String> toNamedMap(List<String> headers, List<String> values) {
        Map<String, String> map = new LinkedHashMap<>();
        int count = Math.min(headers.size(), values.size());
        for (int i = 0; i < count; i++) {
            map.put(headers.get(i), values.get(i));
        }
        return Collections.unmodifiableMap(map);
    }

    private static Map<String, String> flattenObjectToStrings(Map<String, Object> obj) {
        Map<String, String> out = new LinkedHashMap<>();
        for (Map.Entry<String, Object> e : obj.entrySet()) {
            out.put(e.getKey(), e.getValue() == null ? "" : String.valueOf(e.getValue()).trim());
        }
        return out;
    }

    private static String truncate(String raw) {
        if (raw == null) return null;
        return raw.length() <= MAX_SNIPPET_LEN ? raw : raw.substring(0, MAX_SNIPPET_LEN);
    }
}
