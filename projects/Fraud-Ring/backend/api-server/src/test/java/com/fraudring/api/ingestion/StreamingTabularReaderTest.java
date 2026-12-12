package com.fraudring.api.ingestion;

import com.fraudring.api.ingestion.parser.ParsedRow;
import com.fraudring.api.ingestion.parser.StreamingFormat;
import com.fraudring.api.ingestion.parser.StreamingTabularReader;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.zip.GZIPOutputStream;

import static org.junit.jupiter.api.Assertions.*;

class StreamingTabularReaderTest {

    @TempDir
    Path tempDir;

    @Test
    void streamsCsvWithQuotedFieldsAndTsvCleanly() throws IOException {
        Path csv = tempDir.resolve("quoted.csv");
        Files.writeString(csv, """
                source,target,type,weight
                "ACC,001","ACC""002",TRANSFER,125.50
                ACC_003,ACC_004,SHARED_DEVICE,1.0
                """);

        var sample = StreamingTabularReader.inspectSample(csv, StreamingFormat.CSV, ',', null, 5);
        assertTrue(sample.inferredHeader());
        assertEquals(List.of("source", "target", "type", "weight"), sample.detectedColumns());
        assertEquals(2, sample.sampleRows().size());
        assertEquals("ACC,001", sample.sampleRows().get(0).get("source"));
        assertEquals("ACC\"002", sample.sampleRows().get(0).get("target"));

        Path tsv = tempDir.resolve("edges.tsv");
        Files.writeString(tsv, "src\tdst\trel\nN1\tN2\tWIRE\nN2\tN3\tCASH\n");
        List<ParsedRow> tsvRows = new ArrayList<>();
        StreamingTabularReader.stream(tsv, StreamingFormat.TSV, '\t', true, tsvRows::add, null);
        assertEquals(2, tsvRows.size());
        assertEquals("WIRE", tsvRows.get(0).valueByKeyOrIndex("rel"));
    }

    @Test
    void streamsHeaderlessGzippedSnapSignedFormat() throws IOException {
        Path gz = tempDir.resolve("snap_otc.csv.gz");
        String content = "6,2,4,1289241911.72836\n6,5,-8,1289241941.53378\n";
        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        try (GZIPOutputStream gos = new GZIPOutputStream(baos)) {
            gos.write(content.getBytes(StandardCharsets.UTF_8));
        }
        Files.write(gz, baos.toByteArray());

        var sample = StreamingTabularReader.inspectSample(gz, StreamingFormat.CSV_GZ, ',', null, 5);
        assertFalse(sample.inferredHeader());
        assertEquals(List.of("0", "1", "2", "3"), sample.detectedColumns());

        List<ParsedRow> rows = new ArrayList<>();
        StreamingTabularReader.stream(gz, StreamingFormat.CSV_GZ, ',', false, rows::add, null);
        assertEquals(2, rows.size());
        assertEquals("-8", rows.get(1).valueByKeyOrIndex("2"));
    }

    @Test
    void streamsJsonObjectWithIsolatedNodesAndJsonlWithMalformedLine() throws IOException {
        Path json = tempDir.resolve("graph.json");
        Files.writeString(json, """
                {
                  "nodes": ["A", "B", "ISOLATED_1"],
                  "edges": [
                    {"src": "A", "dst": "B", "weight": 10.5}
                  ]
                }
                """);
        List<ParsedRow> jsonRows = new ArrayList<>();
        List<String> isoNodes = new ArrayList<>();
        StreamingTabularReader.stream(json, StreamingFormat.JSON, ',', true, jsonRows::add, isoNodes::add);
        assertEquals(1, jsonRows.size());
        assertEquals(List.of("A", "B", "ISOLATED_1"), isoNodes);

        Path jsonl = tempDir.resolve("edges.jsonl");
        Files.writeString(jsonl, """
                {"src":"X","dst":"Y","weight":5}
                {corrupt json line
                {"src":"Y","dst":"Z","weight":9}
                """);
        List<ParsedRow> jsonlRows = new ArrayList<>();
        StreamingTabularReader.stream(jsonl, StreamingFormat.JSONL, ',', true, jsonlRows::add, null);
        assertEquals(3, jsonlRows.size());
        assertFalse(jsonlRows.get(0).malformed());
        assertTrue(jsonlRows.get(1).malformed());
        assertFalse(jsonlRows.get(2).malformed());
    }
}
