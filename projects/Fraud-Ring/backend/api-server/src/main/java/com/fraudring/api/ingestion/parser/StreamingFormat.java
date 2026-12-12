package com.fraudring.api.ingestion.parser;

import com.fraudring.api.common.ApiExceptions;

import java.util.Locale;

public enum StreamingFormat {
    CSV,
    CSV_GZ,
    TSV,
    JSON,
    JSONL;

    public static StreamingFormat detect(String filename, String explicitFormat) {
        if (explicitFormat != null && !explicitFormat.isBlank()) {
            try {
                return StreamingFormat.valueOf(explicitFormat.trim().toUpperCase(Locale.ROOT));
            } catch (IllegalArgumentException ex) {
                throw new ApiExceptions.BadRequestException(
                        "Unsupported file format '" + explicitFormat + "'. Supported formats: CSV, CSV_GZ, TSV, JSON, JSONL.");
            }
        }
        if (filename == null || filename.isBlank()) {
            throw new ApiExceptions.BadRequestException("Filename or explicit fileFormat is required.");
        }
        String lower = filename.trim().toLowerCase(Locale.ROOT);
        if (lower.endsWith(".csv.gz")) return CSV_GZ;
        if (lower.endsWith(".csv")) return CSV;
        if (lower.endsWith(".tsv")) return TSV;
        if (lower.endsWith(".jsonl") || lower.endsWith(".ndjson")) return JSONL;
        if (lower.endsWith(".json")) return JSON;
        throw new ApiExceptions.BadRequestException(
                "Unsupported file extension for '" + filename + "'. Supported: .csv, .csv.gz, .tsv, .json, .jsonl.");
    }
}
