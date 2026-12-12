package com.fraudring.api.ingestion.service;

import com.fraudring.api.common.ApiExceptions;
import com.fraudring.api.config.AppProperties;
import com.fraudring.api.dataset.model.DatasetEntity;
import com.fraudring.api.dataset.model.DatasetOriginCategory;
import com.fraudring.api.dataset.model.DatasetStatus;
import com.fraudring.api.dataset.model.GraphProfile;
import com.fraudring.api.dataset.repository.DatasetRepository;
import com.fraudring.api.ingestion.dto.IngestionDtos;
import com.fraudring.api.ingestion.model.DatasetImportEntity;
import com.fraudring.api.ingestion.model.DatasetQualityReportEntity;
import com.fraudring.api.ingestion.model.ImportErrorEntity;
import com.fraudring.api.ingestion.parser.ParsedRow;
import com.fraudring.api.ingestion.parser.StreamingFormat;
import com.fraudring.api.ingestion.parser.StreamingTabularReader;
import com.fraudring.api.ingestion.repository.DatasetImportRepository;
import com.fraudring.api.ingestion.repository.DatasetQualityReportRepository;
import com.fraudring.api.ingestion.repository.ImportErrorRepository;
import com.fraudring.core.model.AdjacencyListGraph;
import com.fraudring.core.model.GraphDirectionality;
import com.fraudring.core.model.GraphEdgeRecord;
import com.fraudring.core.model.ProjectionMode;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.DigestInputStream;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.sql.PreparedStatement;
import java.sql.Types;
import java.time.Instant;
import java.util.*;

/**
 * Multi-format streaming dataset ingestion engine supporting CSV, CSV.GZ, TSV, JSON, and JSONL.
 * Streams uploaded files directly to disk while computing SHA-256 checksums, runs configurable
 * validation with transparent quality scoring, persists bounded import errors, and writes
 * normalized vertices and directed/signed edges in JDBC batches without loading large files
 * wholly into memory.
 */
@Service
public class DatasetIngestionService {

    private static final Logger log = LoggerFactory.getLogger(DatasetIngestionService.class);
    private static final String QUALITY_FORMULA =
            "quality_score = 0.40 * completeness_score + 0.40 * validity_score + 0.20 * uniqueness_score";
    private static final Set<String> VALID_NODE_TYPES = Set.of(
            "ACCOUNT", "TRADER_IDENTITY", "TRANSACTION", "MERCHANT", "DEVICE", "INSTRUMENT", "VERTEX"
    );

    private final DatasetRepository datasetRepository;
    private final DatasetImportRepository importRepository;
    private final DatasetQualityReportRepository qualityReportRepository;
    private final ImportErrorRepository importErrorRepository;
    private final JdbcTemplate jdbcTemplate;
    private final AppProperties appProperties;

    public DatasetIngestionService(
            DatasetRepository datasetRepository,
            DatasetImportRepository importRepository,
            DatasetQualityReportRepository qualityReportRepository,
            ImportErrorRepository importErrorRepository,
            JdbcTemplate jdbcTemplate,
            AppProperties appProperties
    ) {
        this.datasetRepository = datasetRepository;
        this.importRepository = importRepository;
        this.qualityReportRepository = qualityReportRepository;
        this.importErrorRepository = importErrorRepository;
        this.jdbcTemplate = jdbcTemplate;
        this.appProperties = appProperties;
    }

    @Transactional
    public IngestionDtos.UploadInspectionResponse uploadAndInspect(
            MultipartFile file,
            String explicitFormat,
            Boolean hasHeader,
            String delimiter
    ) {
        if (file == null || file.isEmpty()) {
            throw new ApiExceptions.BadRequestException("Uploaded file is empty.");
        }
        String originalFilename = file.getOriginalFilename() != null ? file.getOriginalFilename() : "upload.csv";
        StreamingFormat format = StreamingFormat.detect(originalFilename, explicitFormat);
        char delimChar = resolveDelimiter(format, delimiter);

        Path stagingDir = Path.of(appProperties.getIngestion().getStagingDir());
        Path stagedPath;
        String sha256;
        long bytesWritten;

        try {
            Files.createDirectories(stagingDir);
            String safeName = UUID.randomUUID() + "_" + originalFilename.replaceAll("[^a-zA-Z0-9._-]", "_");
            stagedPath = stagingDir.resolve(safeName);

            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            try (InputStream rawIn = file.getInputStream();
                 DigestInputStream digestIn = new DigestInputStream(rawIn, digest);
                 OutputStream out = Files.newOutputStream(stagedPath)) {
                bytesWritten = digestIn.transferTo(out);
            }
            sha256 = HexFormat.of().formatHex(digest.digest());
        } catch (IOException | NoSuchAlgorithmException ex) {
            throw new IllegalStateException("Failed to stage uploaded file", ex);
        }

        if (bytesWritten == 0) {
            deleteQuietly(stagedPath);
            throw new ApiExceptions.BadRequestException("Uploaded file contains 0 bytes.");
        }

        StreamingTabularReader.InspectionResult inspection;
        try {
            inspection = StreamingTabularReader.inspectSample(stagedPath, format, delimChar, hasHeader, 10);
        } catch (IOException ex) {
            deleteQuietly(stagedPath);
            throw new ApiExceptions.BadRequestException("Failed to inspect uploaded file: " + ex.getMessage());
        }

        String baseName = stripExtension(originalFilename);
        String uniqueSlug = slugify(baseName) + "-" + UUID.randomUUID().toString().substring(0, 8);

        DatasetEntity dataset = new DatasetEntity();
        dataset.setName(baseName);
        dataset.setSlug(uniqueSlug);
        dataset.setOriginCategory(DatasetOriginCategory.USER_IMPORTED);
        dataset.setGraphProfile(GraphProfile.ACCOUNT_RELATIONSHIP);
        dataset.setDirectionality(GraphDirectionality.DIRECTED);
        dataset.setStatus(DatasetStatus.STAGING);
        dataset.setOriginalSource("User Uploaded File (" + originalFilename + ")");
        dataset.setPublisher("Local Investigator Upload");
        dataset.setLicence("User-Provided — Verify Upstream Licence");
        dataset.setAttribution("Uploaded via Fraud-Ring Connectivity Investigation Platform");
        dataset.setOriginalFilename(originalFilename);
        dataset.setFileFormat(format.name());
        dataset.setFileChecksumSha256(sha256);
        dataset.setTransformationDescription("Staged for column mapping and validation.");
        dataset = datasetRepository.save(dataset);

        DatasetImportEntity imp = new DatasetImportEntity();
        imp.setDataset(dataset);
        imp.setStage("INSPECTED");
        imp.setStagedFilePath(stagedPath.toAbsolutePath().toString());
        imp.setFileSizeBytes(bytesWritten);
        imp.setDetectedColumns(inspection.detectedColumns());
        Map<String, Object> preview = new LinkedHashMap<>();
        preview.put("inferredHeader", inspection.inferredHeader());
        preview.put("sampleRows", inspection.sampleRows());
        imp.setPreviewSample(preview);
        imp = importRepository.save(imp);

        log.info("Staged import {} for dataset {} (format={}, sizeBytes={}, sha256={})",
                imp.getId(), dataset.getId(), format, bytesWritten, sha256);

        return new IngestionDtos.UploadInspectionResponse(
                imp.getId(),
                dataset.getId(),
                imp.getStage(),
                originalFilename,
                format.name(),
                bytesWritten,
                sha256,
                inspection.inferredHeader(),
                inspection.detectedColumns(),
                inspection.sampleRows()
        );
    }

    @Transactional
    public IngestionDtos.ValidationPreviewResponse validateImport(
            UUID importId,
            IngestionDtos.ValidateImportRequest req
    ) {
        DatasetImportEntity imp = importRepository.findById(importId)
                .orElseThrow(() -> new ApiExceptions.ResourceNotFoundException("Import session not found: " + importId));
        if ("COMPLETED".equals(imp.getStage())) {
            throw new ApiExceptions.ConflictException("Import " + importId + " has already been committed.");
        }
        Path stagedPath = requireStagedFile(imp);

        DatasetEntity dataset = imp.getDataset();
        StreamingFormat format = StreamingFormat.valueOf(dataset.getFileFormat());
        boolean hasHeader = req.hasHeader() != null ? req.hasHeader() : inferHeaderFromImport(imp);
        char delimiter = resolveDelimiter(format, req.delimiter());
        String nodeType = normalizeNodeType(req.nodeType());

        // Apply provenance & semantic metadata to staging dataset
        dataset.setName(req.datasetName().trim());
        dataset.setOriginCategory(req.originCategory());
        dataset.setGraphProfile(req.graphProfile());
        dataset.setDirectionality(req.directionality());
        dataset.setOriginalSource(req.originalSource().trim());
        dataset.setSourceUrl(req.sourceUrl());
        dataset.setPublisher(req.publisher().trim());
        dataset.setLicence(req.licence().trim());
        dataset.setAttribution(req.attribution().trim());
        dataset.setTransformationDescription(req.transformationDescription().trim());
        dataset.setStatus(DatasetStatus.VALIDATING);
        dataset.setUpdatedAt(Instant.now());

        Map<String, Object> mapping = new LinkedHashMap<>();
        mapping.put("sourceColumn", req.sourceColumn().trim());
        mapping.put("targetColumn", req.targetColumn().trim());
        mapping.put("relationshipTypeColumn", req.relationshipTypeColumn());
        mapping.put("defaultRelationshipType",
                req.defaultRelationshipType() != null && !req.defaultRelationshipType().isBlank()
                        ? req.defaultRelationshipType().trim()
                        : "RELATIONSHIP");
        mapping.put("edgeSignColumn", req.edgeSignColumn());
        mapping.put("deriveSignFromWeight", Boolean.TRUE.equals(req.deriveSignFromWeight()));
        mapping.put("weightColumn", req.weightColumn());
        mapping.put("eventStepColumn", req.eventStepColumn());
        mapping.put("nodeType", nodeType);
        mapping.put("hasHeader", hasHeader);
        mapping.put("delimiter", String.valueOf(delimiter));
        if (req.explicitIsolatedNodeIds() != null && !req.explicitIsolatedNodeIds().isEmpty()) {
            mapping.put("explicitIsolatedNodeIds", req.explicitIsolatedNodeIds());
        }
        imp.setColumnMapping(mapping);

        // Stream dry-run validation
        ValidationAccumulator acc = runStreamingScan(stagedPath, format, delimiter, hasHeader, mapping, null);

        if (acc.totalRows == 0 && acc.nodeToIndex.isEmpty()) {
            throw new ApiExceptions.BadRequestException("Input file contains zero data records and zero vertices.");
        }

        QualityScores scores = computeQualityScores(acc);
        List<String> warnings = buildWarnings(dataset.getDirectionality(), acc);

        imp.setStage("VALIDATED");
        imp.setAcceptedRows(acc.acceptedRows);
        imp.setRejectedRows(acc.rejectedRows);
        imp.setDuplicateRows(acc.duplicateDirectedRows);
        imp.setWarnings(warnings);
        importRepository.save(imp);

        // Persist bounded error diagnostics from validation pass
        importErrorRepository.deleteByDatasetImportId(imp.getId());
        persistImportErrors(imp.getId(), acc.recordedErrors);

        dataset.setOriginalRecordCount(acc.totalRows);
        dataset.setInvalidRecordCount(acc.rejectedRows);
        dataset.setMissingValueCount(acc.missingIdentifierRows);
        dataset.setDuplicateCount(acc.duplicateDirectedRows);
        datasetRepository.save(dataset);

        ProjectionMode projectionMode = dataset.getDirectionality() == GraphDirectionality.DIRECTED
                ? ProjectionMode.UNDIRECTED_PROJECTION
                : ProjectionMode.NATIVE_UNDIRECTED;

        List<IngestionDtos.ImportErrorItem> sampleErrors = acc.recordedErrors.stream()
                .limit(25)
                .map(e -> new IngestionDtos.ImportErrorItem(null, e.rowNumber, e.errorCode, e.severity, e.message, e.rawSnippet))
                .toList();

        return new IngestionDtos.ValidationPreviewResponse(
                imp.getId(),
                dataset.getId(),
                imp.getStage(),
                acc.totalRows,
                acc.acceptedRows,
                acc.rejectedRows,
                acc.duplicateDirectedRows,
                acc.collapsedUndirectedRows,
                acc.selfLoopRows,
                acc.missingIdentifierRows,
                acc.malformedRows,
                acc.nodeToIndex.size(),
                acc.isolatedNodeCount(),
                scores.qualityScore,
                projectionMode.name(),
                warnings,
                sampleErrors
        );
    }

    @Transactional
    public IngestionDtos.ImportStatusResponse commitImport(UUID importId) {
        DatasetImportEntity imp = importRepository.findById(importId)
                .orElseThrow(() -> new ApiExceptions.ResourceNotFoundException("Import session not found: " + importId));
        if (!"VALIDATED".equals(imp.getStage())) {
            throw new ApiExceptions.BadRequestException(
                    "Import " + importId + " must be in VALIDATED stage before commit (current stage: " + imp.getStage() + ").");
        }
        Path stagedPath = requireStagedFile(imp);
        DatasetEntity dataset = imp.getDataset();
        if (dataset.getActiveExperimentCount() > 0) {
            throw new ApiExceptions.ConflictException("Dataset is locked by an active experiment.");
        }

        Map<String, Object> mapping = imp.getColumnMapping();
        StreamingFormat format = StreamingFormat.valueOf(dataset.getFileFormat());
        boolean hasHeader = Boolean.TRUE.equals(mapping.get("hasHeader"));
        char delimiter = resolveDelimiter(format, String.valueOf(mapping.getOrDefault("delimiter", ",")));
        String nodeType = normalizeNodeType(String.valueOf(mapping.getOrDefault("nodeType", "ACCOUNT")));

        imp.setStage("IMPORTING");
        importRepository.saveAndFlush(imp);

        // Pass 1: stream once to build canonical dense node index map, degrees, and quality counters
        ValidationAccumulator acc = runStreamingScan(stagedPath, format, delimiter, hasHeader, mapping, null);

        // Batch insert graph_nodes in deterministic 0..V-1 order and retrieve DB PKs
        int batchSize = appProperties.getIngestion().getJdbcBatchSize();
        UUID datasetId = dataset.getId();
        List<String> orderedExternalIds = acc.orderedExternalIds;
        int vCount = orderedExternalIds.size();

        List<Object[]> nodeBatch = new ArrayList<>(Math.min(batchSize, Math.max(1, vCount)));
        for (int idx = 0; idx < vCount; idx++) {
            int inDeg = acc.inDegree[idx];
            int outDeg = acc.outDegree[idx];
            int undirDeg = acc.undirectedDegree[idx];
            nodeBatch.add(new Object[]{
                    datasetId, idx, orderedExternalIds.get(idx), nodeType, undirDeg, inDeg, outDeg
            });
            if (nodeBatch.size() >= batchSize) {
                flushNodeBatch(nodeBatch);
            }
        }
        if (!nodeBatch.isEmpty()) {
            flushNodeBatch(nodeBatch);
        }

        // Map dense node_index -> persisted graph_nodes.id in one sequential query
        long[] nodeDbIdByIndex = new long[vCount];
        jdbcTemplate.query(
                "SELECT node_index, id FROM graph_nodes WHERE dataset_id = ? ORDER BY node_index ASC",
                rs -> {
                    nodeDbIdByIndex[rs.getInt(1)] = rs.getLong(2);
                },
                datasetId
        );

        // Pass 2: stream edges directly into JDBC batches (never holding all edge rows in heap!)
        List<EdgeBatchItem> edgeBatch = new ArrayList<>(batchSize);
        runStreamingScan(stagedPath, format, delimiter, hasHeader, mapping, edge -> {
            edgeBatch.add(new EdgeBatchItem(
                    datasetId,
                    nodeDbIdByIndex[edge.sourceIdx],
                    nodeDbIdByIndex[edge.targetIdx],
                    edge.sourceIdx,
                    edge.targetIdx,
                    edge.relationshipType,
                    edge.edgeSign,
                    edge.weight,
                    edge.eventStep,
                    edge.duplicate
            ));
            if (edgeBatch.size() >= batchSize) {
                flushEdgeBatch(edgeBatch);
            }
        });
        if (!edgeBatch.isEmpty()) {
            flushEdgeBatch(edgeBatch);
        }

        // Persist final quality report & error diagnostics
        QualityScores scores = computeQualityScores(acc);
        saveQualityReport(dataset, acc, scores);
        importErrorRepository.deleteByDatasetImportId(imp.getId());
        persistImportErrors(imp.getId(), acc.recordedErrors);

        dataset.setOriginalRecordCount(acc.totalRows);
        dataset.setImportedRecordCount(acc.acceptedRows);
        dataset.setNodeCount(vCount);
        dataset.setEdgeCount((int) Math.min(Integer.MAX_VALUE, acc.acceptedRows));
        dataset.setIsolatedNodeCount(acc.isolatedNodeCount());
        dataset.setDuplicateCount(acc.duplicateDirectedRows);
        dataset.setInvalidRecordCount(acc.rejectedRows);
        dataset.setMissingValueCount(acc.missingIdentifierRows);
        dataset.setImportDate(Instant.now());
        dataset.setUpdatedAt(Instant.now());
        dataset.setStatus(DatasetStatus.READY);
        datasetRepository.save(dataset);

        imp.setStage("COMPLETED");
        imp.setAcceptedRows(acc.acceptedRows);
        imp.setRejectedRows(acc.rejectedRows);
        imp.setDuplicateRows(acc.duplicateDirectedRows);
        imp.setCompletedAt(Instant.now());
        imp.setStagedFilePath(null);
        importRepository.save(imp);

        deleteQuietly(stagedPath);
        log.info("Committed import {} -> dataset {} (V={}, E={}, isolated={}, duplicates={}, rejected={})",
                imp.getId(), datasetId, vCount, acc.acceptedRows, acc.isolatedNodeCount(),
                acc.duplicateDirectedRows, acc.rejectedRows);

        return toImportStatus(imp);
    }

    /**
     * Persists a generated {@link AdjacencyListGraph} from {@code graph-core} via batched JDBC
     * inserts and creates its transparent {@link DatasetQualityReportEntity}.
     */
    @Transactional
    public void persistGeneratedGraph(DatasetEntity dataset, AdjacencyListGraph graph) {
        UUID datasetId = dataset.getId();
        int batchSize = appProperties.getIngestion().getJdbcBatchSize();
        int vCount = graph.vertexCount();

        int[] inDeg = new int[vCount];
        int[] outDeg = new int[vCount];
        for (GraphEdgeRecord rec : graph.originalEdges()) {
            outDeg[rec.sourceIndex()]++;
            inDeg[rec.targetIndex()]++;
        }

        List<Object[]> nodeBatch = new ArrayList<>(Math.min(batchSize, Math.max(1, vCount)));
        for (int i = 0; i < vCount; i++) {
            nodeBatch.add(new Object[]{
                    datasetId, i, graph.externalId(i), "ACCOUNT", graph.undirectedDegree(i), inDeg[i], outDeg[i]
            });
            if (nodeBatch.size() >= batchSize) {
                flushNodeBatch(nodeBatch);
            }
        }
        if (!nodeBatch.isEmpty()) {
            flushNodeBatch(nodeBatch);
        }

        long[] nodeDbIds = new long[vCount];
        jdbcTemplate.query(
                "SELECT node_index, id FROM graph_nodes WHERE dataset_id = ? ORDER BY node_index ASC",
                rs -> {
                    nodeDbIds[rs.getInt(1)] = rs.getLong(2);
                },
                datasetId
        );

        Set<Long> seenUndirected = new HashSet<>();
        List<EdgeBatchItem> edgeBatch = new ArrayList<>(Math.min(batchSize, Math.max(1, graph.originalEdges().size())));
        for (GraphEdgeRecord rec : graph.originalEdges()) {
            int a = Math.min(rec.sourceIndex(), rec.targetIndex());
            int b = Math.max(rec.sourceIndex(), rec.targetIndex());
            boolean dup = !seenUndirected.add((((long) a) << 32) | (b & 0xFFFFFFFFL));
            edgeBatch.add(new EdgeBatchItem(
                    datasetId,
                    nodeDbIds[rec.sourceIndex()],
                    nodeDbIds[rec.targetIndex()],
                    rec.sourceIndex(),
                    rec.targetIndex(),
                    rec.relationshipType(),
                    rec.edgeSign() != null ? rec.edgeSign().shortValue() : null,
                    rec.weight(),
                    rec.eventStep(),
                    dup
            ));
            if (edgeBatch.size() >= batchSize) {
                flushEdgeBatch(edgeBatch);
            }
        }
        if (!edgeBatch.isEmpty()) {
            flushEdgeBatch(edgeBatch);
        }

        long totalRows = graph.rawEdgeCount();
        long duplicates = graph.duplicateOrCollapsedEdgeCount();
        long selfLoops = graph.selfLoopRejectedCount();
        BigDecimal completeness = BigDecimal.valueOf(100.00).setScale(2, RoundingMode.HALF_UP);
        BigDecimal validity = totalRows == 0
                ? BigDecimal.valueOf(100.00).setScale(2, RoundingMode.HALF_UP)
                : pct(totalRows - selfLoops, totalRows);
        BigDecimal uniqueness = totalRows == 0
                ? BigDecimal.valueOf(100.00).setScale(2, RoundingMode.HALF_UP)
                : pct(totalRows - duplicates, totalRows);
        BigDecimal composite = completeness.multiply(BigDecimal.valueOf(0.40))
                .add(validity.multiply(BigDecimal.valueOf(0.40)))
                .add(uniqueness.multiply(BigDecimal.valueOf(0.20)))
                .setScale(2, RoundingMode.HALF_UP);

        DatasetQualityReportEntity qr = qualityReportRepository.findByDatasetId(datasetId)
                .orElseGet(DatasetQualityReportEntity::new);
        qr.setDataset(dataset);
        qr.setQualityScore(composite);
        qr.setCompletenessScore(completeness);
        qr.setValidityScore(validity);
        qr.setUniquenessScore(uniqueness);
        qr.setFormulaDescription(QUALITY_FORMULA);
        qr.setMetricsBreakdown(Map.of(
                "totalSourceRows", totalRows,
                "acceptedRows", graph.originalEdges().size(),
                "uniqueUndirectedEdges", graph.undirectedEdgeCount(),
                "duplicateOrCollapsedEdges", duplicates,
                "selfLoopsRejected", selfLoops,
                "missingIdentifierRows", 0,
                "malformedRows", 0,
                "isolatedVertices", graph.isolatedVertexCount()
        ));
        qr.setGeneratedAt(Instant.now());
        qualityReportRepository.save(qr);
    }

    @Transactional(readOnly = true)
    public IngestionDtos.ImportStatusResponse getImportStatus(UUID importId) {
        DatasetImportEntity imp = importRepository.findById(importId)
                .orElseThrow(() -> new ApiExceptions.ResourceNotFoundException("Import session not found: " + importId));
        return toImportStatus(imp);
    }

    @Transactional(readOnly = true)
    public List<IngestionDtos.ImportStatusResponse> listImportHistory(UUID datasetId) {
        if (!datasetRepository.existsById(datasetId)) {
            throw new ApiExceptions.ResourceNotFoundException("Dataset not found: " + datasetId);
        }
        return importRepository.findByDatasetIdOrderByStartedAtDesc(datasetId).stream()
                .map(this::toImportStatus)
                .toList();
    }

    @Transactional(readOnly = true)
    public Page<IngestionDtos.ImportErrorItem> listImportErrors(UUID importId, Pageable pageable) {
        if (!importRepository.existsById(importId)) {
            throw new ApiExceptions.ResourceNotFoundException("Import session not found: " + importId);
        }
        return importErrorRepository.findByDatasetImportIdOrderByRowNumberAsc(importId, pageable)
                .map(e -> new IngestionDtos.ImportErrorItem(
                        e.getId(), e.getRowNumber(), e.getErrorCode(), e.getSeverity(), e.getMessage(), e.getRawSnippet()));
    }

    @Transactional(readOnly = true)
    public IngestionDtos.QualityReportResponse getQualityReport(UUID datasetId) {
        DatasetQualityReportEntity qr = qualityReportRepository.findByDatasetId(datasetId)
                .orElseThrow(() -> new ApiExceptions.ResourceNotFoundException(
                        "Quality report not found for dataset: " + datasetId));
        return new IngestionDtos.QualityReportResponse(
                datasetId,
                qr.getQualityScore(),
                qr.getCompletenessScore(),
                qr.getValidityScore(),
                qr.getUniquenessScore(),
                qr.getFormulaDescription(),
                qr.getMetricsBreakdown(),
                qr.getGeneratedAt()
        );
    }

    private ValidationAccumulator runStreamingScan(
            Path stagedPath,
            StreamingFormat format,
            char delimiter,
            boolean hasHeader,
            Map<String, Object> mapping,
            java.util.function.Consumer<StreamedEdge> edgeSink
    ) {
        String sourceCol = String.valueOf(mapping.get("sourceColumn"));
        String targetCol = String.valueOf(mapping.get("targetColumn"));
        String relTypeCol = asOptionalString(mapping.get("relationshipTypeColumn"));
        String defaultRelType = String.valueOf(mapping.getOrDefault("defaultRelationshipType", "RELATIONSHIP"));
        String signCol = asOptionalString(mapping.get("edgeSignColumn"));
        boolean deriveSign = Boolean.TRUE.equals(mapping.get("deriveSignFromWeight"));
        String weightCol = asOptionalString(mapping.get("weightColumn"));
        String stepCol = asOptionalString(mapping.get("eventStepColumn"));
        int maxErrors = appProperties.getIngestion().getMaxStoredErrors();

        ValidationAccumulator acc = new ValidationAccumulator(maxErrors);

        @SuppressWarnings("unchecked")
        List<String> explicitIsolated = (List<String>) mapping.get("explicitIsolatedNodeIds");
        if (explicitIsolated != null) {
            for (String nid : explicitIsolated) {
                if (nid != null && !nid.isBlank()) {
                    acc.getOrCreateVertex(nid.trim());
                }
            }
        }

        try {
            StreamingTabularReader.stream(stagedPath, format, delimiter, hasHeader, row -> {
                acc.totalRows++;
                if (row.malformed()) {
                    acc.rejectedRows++;
                    acc.malformedRows++;
                    acc.recordError(row.rowNumber(), "MALFORMED_ROW", "ERROR", row.malformedReason(), row.rawSnippet());
                    return;
                }
                String src = row.valueByKeyOrIndex(sourceCol);
                String tgt = row.valueByKeyOrIndex(targetCol);
                if (src == null || src.isBlank() || tgt == null || tgt.isBlank()) {
                    acc.rejectedRows++;
                    acc.missingIdentifierRows++;
                    String code = (src == null || src.isBlank()) ? "MISSING_SOURCE_ID" : "MISSING_TARGET_ID";
                    acc.recordError(row.rowNumber(), code, "ERROR",
                            "Required endpoint identifier is missing or blank.", row.rawSnippet());
                    return;
                }
                src = src.trim();
                tgt = tgt.trim();
                if (src.length() > 128 || tgt.length() > 128) {
                    acc.rejectedRows++;
                    acc.malformedRows++;
                    acc.recordError(row.rowNumber(), "IDENTIFIER_TOO_LONG", "ERROR",
                            "Vertex external identifier exceeds 128 character limit.", row.rawSnippet());
                    return;
                }

                // Register vertices before self-loop check so isolated self-loop node is preserved
                if (src.equals(tgt)) {
                    acc.getOrCreateVertex(src);
                    acc.rejectedRows++;
                    acc.selfLoopRows++;
                    acc.recordError(row.rowNumber(), "SELF_LOOP", "ERROR",
                            "Self-loop edge (" + src + " -> " + tgt + ") rejected for simple connectivity graph.",
                            row.rawSnippet());
                    return;
                }

                Double weight = null;
                if (weightCol != null) {
                    String rawW = row.valueByKeyOrIndex(weightCol);
                    if (rawW != null && !rawW.isBlank()) {
                        try {
                            weight = Double.parseDouble(rawW.trim());
                            if (Double.isNaN(weight) || Double.isInfinite(weight)) {
                                throw new NumberFormatException("Non-finite value");
                            }
                        } catch (NumberFormatException ex) {
                            acc.rejectedRows++;
                            acc.malformedRows++;
                            acc.recordError(row.rowNumber(), "INVALID_NUMERIC", "ERROR",
                                    "Invalid numeric weight '" + rawW + "'.", row.rawSnippet());
                            return;
                        }
                    }
                }

                Short sign = null;
                if (signCol != null) {
                    String rawSign = row.valueByKeyOrIndex(signCol);
                    if (rawSign != null && !rawSign.isBlank()) {
                        try {
                            double parsed = Double.parseDouble(rawSign.trim());
                            sign = (short) (parsed > 0 ? 1 : (parsed < 0 ? -1 : 0));
                        } catch (NumberFormatException ex) {
                            acc.rejectedRows++;
                            acc.malformedRows++;
                            acc.recordError(row.rowNumber(), "INVALID_EDGE_SIGN", "ERROR",
                                    "Invalid signed value '" + rawSign + "'.", row.rawSnippet());
                            return;
                        }
                    }
                } else if (deriveSign && weight != null) {
                    sign = (short) (weight > 0 ? 1 : (weight < 0 ? -1 : 0));
                }

                Long step = null;
                if (stepCol != null) {
                    String rawStep = row.valueByKeyOrIndex(stepCol);
                    if (rawStep != null && !rawStep.isBlank()) {
                        try {
                            step = (long) Double.parseDouble(rawStep.trim());
                        } catch (NumberFormatException ex) {
                            acc.rejectedRows++;
                            acc.malformedRows++;
                            acc.recordError(row.rowNumber(), "INVALID_STEP", "ERROR",
                                    "Invalid numeric event step '" + rawStep + "'.", row.rawSnippet());
                            return;
                        }
                    }
                }

                String relType = defaultRelType;
                if (relTypeCol != null) {
                    String rawRel = row.valueByKeyOrIndex(relTypeCol);
                    if (rawRel != null && !rawRel.isBlank()) {
                        relType = rawRel.trim();
                        if (relType.length() > 48) {
                            relType = relType.substring(0, 48);
                        }
                    }
                } else if (sign != null) {
                    relType = sign < 0 ? "DISTRUST_RATING" : (sign > 0 ? "TRUST_RATING" : defaultRelType);
                }

                int u = acc.getOrCreateVertex(src);
                int v = acc.getOrCreateVertex(tgt);

                long dirKey = (((long) u) << 32) | (v & 0xFFFFFFFFL);
                boolean dupDirected = !acc.seenDirectedEdges.add(dirKey);
                if (dupDirected) {
                    acc.duplicateDirectedRows++;
                    acc.recordError(row.rowNumber(), "DUPLICATE_EDGE", "WARNING",
                            "Duplicate directed edge (" + src + " -> " + tgt + ") detected.", row.rawSnippet());
                }

                int a = Math.min(u, v);
                int b = Math.max(u, v);
                long undirKey = (((long) a) << 32) | (b & 0xFFFFFFFFL);
                boolean isNewUndirected = acc.seenUndirectedEdges.add(undirKey);
                if (!isNewUndirected) {
                    acc.collapsedUndirectedRows++;
                }

                acc.acceptedRows++;
                acc.incrementDegrees(u, v, isNewUndirected);

                if (edgeSink != null) {
                    edgeSink.accept(new StreamedEdge(u, v, relType, sign, weight, step, dupDirected));
                }
            }, isolatedId -> {
                if (isolatedId != null && !isolatedId.isBlank()) {
                    acc.getOrCreateVertex(isolatedId.trim());
                }
            });
        } catch (IOException ex) {
            throw new ApiExceptions.BadRequestException("Failed while streaming file: " + ex.getMessage());
        }
        return acc;
    }

    private void flushNodeBatch(List<Object[]> batch) {
        jdbcTemplate.batchUpdate(
                """
                INSERT INTO graph_nodes (dataset_id, node_index, external_id, node_type, degree, in_degree, out_degree)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                batch
        );
        batch.clear();
    }

    private void flushEdgeBatch(List<EdgeBatchItem> batch) {
        jdbcTemplate.batchUpdate(
                """
                INSERT INTO graph_edges (
                    dataset_id, source_node_id, target_node_id, source_node_index, target_node_index,
                    relationship_type, edge_sign, weight, event_step, is_duplicate
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                batch,
                batch.size(),
                (PreparedStatement ps, EdgeBatchItem item) -> {
                    ps.setObject(1, item.datasetId);
                    ps.setLong(2, item.sourceNodeId);
                    ps.setLong(3, item.targetNodeId);
                    ps.setInt(4, item.sourceNodeIndex);
                    ps.setInt(5, item.targetNodeIndex);
                    ps.setString(6, item.relationshipType);
                    if (item.edgeSign != null) ps.setShort(7, item.edgeSign); else ps.setNull(7, Types.SMALLINT);
                    if (item.weight != null) ps.setDouble(8, item.weight); else ps.setNull(8, Types.DOUBLE);
                    if (item.eventStep != null) ps.setLong(9, item.eventStep); else ps.setNull(9, Types.BIGINT);
                    ps.setBoolean(10, item.duplicate);
                }
        );
        batch.clear();
    }

    private void persistImportErrors(UUID importId, List<ErrorRecord> errors) {
        if (errors.isEmpty()) return;
        jdbcTemplate.batchUpdate(
                "INSERT INTO import_errors (import_id, row_number, error_code, severity, message, raw_snippet) VALUES (?, ?, ?, ?, ?, ?)",
                errors,
                Math.min(1000, errors.size()),
                (ps, err) -> {
                    ps.setObject(1, importId);
                    ps.setLong(2, err.rowNumber);
                    ps.setString(3, err.errorCode);
                    ps.setString(4, err.severity);
                    ps.setString(5, err.message);
                    ps.setString(6, err.rawSnippet);
                }
        );
    }

    private void saveQualityReport(DatasetEntity dataset, ValidationAccumulator acc, QualityScores scores) {
        DatasetQualityReportEntity qr = qualityReportRepository.findByDatasetId(dataset.getId())
                .orElseGet(DatasetQualityReportEntity::new);
        qr.setDataset(dataset);
        qr.setQualityScore(scores.qualityScore);
        qr.setCompletenessScore(scores.completenessScore);
        qr.setValidityScore(scores.validityScore);
        qr.setUniquenessScore(scores.uniquenessScore);
        qr.setFormulaDescription(QUALITY_FORMULA);
        qr.setMetricsBreakdown(Map.of(
                "totalSourceRows", acc.totalRows,
                "acceptedRows", acc.acceptedRows,
                "rejectedRows", acc.rejectedRows,
                "duplicateDirectedRows", acc.duplicateDirectedRows,
                "collapsedUndirectedEdges", acc.collapsedUndirectedRows,
                "selfLoopRows", acc.selfLoopRows,
                "missingIdentifierRows", acc.missingIdentifierRows,
                "malformedRows", acc.malformedRows,
                "uniqueNodes", acc.nodeToIndex.size(),
                "isolatedNodes", acc.isolatedNodeCount()
        ));
        qr.setGeneratedAt(Instant.now());
        qualityReportRepository.save(qr);
    }

    private QualityScores computeQualityScores(ValidationAccumulator acc) {
        if (acc.totalRows == 0) {
            BigDecimal full = BigDecimal.valueOf(100.00).setScale(2, RoundingMode.HALF_UP);
            return new QualityScores(full, full, full, full);
        }
        BigDecimal completeness = pct(acc.totalRows - acc.missingIdentifierRows, acc.totalRows);
        BigDecimal validity = pct(acc.acceptedRows, acc.totalRows);
        BigDecimal uniqueness = pct(acc.totalRows - acc.duplicateDirectedRows, acc.totalRows);
        BigDecimal composite = completeness.multiply(BigDecimal.valueOf(0.40))
                .add(validity.multiply(BigDecimal.valueOf(0.40)))
                .add(uniqueness.multiply(BigDecimal.valueOf(0.20)))
                .setScale(2, RoundingMode.HALF_UP);
        return new QualityScores(composite, completeness, validity, uniqueness);
    }

    private static BigDecimal pct(long numerator, long denominator) {
        if (denominator <= 0) return BigDecimal.valueOf(100.00).setScale(2, RoundingMode.HALF_UP);
        double val = Math.max(0.0, Math.min(100.0, (100.0 * numerator) / denominator));
        return BigDecimal.valueOf(val).setScale(2, RoundingMode.HALF_UP);
    }

    private List<String> buildWarnings(GraphDirectionality directionality, ValidationAccumulator acc) {
        List<String> warnings = new ArrayList<>();
        if (directionality == GraphDirectionality.DIRECTED) {
            warnings.add("Directed source graph preserved in graph_edges; undirected connected-component experiments will use explicit UNDIRECTED_PROJECTION (weakly connected components).");
        }
        if (acc.duplicateDirectedRows > 0) {
            warnings.add(acc.duplicateDirectedRows + " duplicate directed edge record(s) detected and flagged.");
        }
        if (acc.collapsedUndirectedRows > 0) {
            warnings.add(acc.collapsedUndirectedRows + " reverse/duplicate edge(s) will collapse under undirected projection without changing connectivity.");
        }
        if (acc.selfLoopRows > 0) {
            warnings.add(acc.selfLoopRows + " self-loop record(s) rejected (endpoint vertices preserved).");
        }
        if (acc.rejectedRows > 0) {
            warnings.add(acc.rejectedRows + " total row(s) rejected; inspect /imports/{importId}/errors for full row diagnostics.");
        }
        return warnings;
    }

    private IngestionDtos.ImportStatusResponse toImportStatus(DatasetImportEntity imp) {
        return new IngestionDtos.ImportStatusResponse(
                imp.getId(),
                imp.getDataset().getId(),
                imp.getStage(),
                imp.getFileSizeBytes(),
                imp.getAcceptedRows(),
                imp.getRejectedRows(),
                imp.getDuplicateRows(),
                imp.getWarnings(),
                imp.getStartedAt(),
                imp.getCompletedAt()
        );
    }

    private static Path requireStagedFile(DatasetImportEntity imp) {
        if (imp.getStagedFilePath() == null || !Files.exists(Path.of(imp.getStagedFilePath()))) {
            throw new ApiExceptions.BadRequestException(
                    "Staged upload file is no longer available for import " + imp.getId() + ". Please re-upload.");
        }
        return Path.of(imp.getStagedFilePath());
    }

    private static boolean inferHeaderFromImport(DatasetImportEntity imp) {
        if (imp.getPreviewSample() != null && imp.getPreviewSample().get("inferredHeader") instanceof Boolean b) {
            return b;
        }
        return true;
    }

    private static char resolveDelimiter(StreamingFormat format, String delimiter) {
        if (format == StreamingFormat.TSV) return '\t';
        if (delimiter == null || delimiter.isEmpty()) return ',';
        if ("\\t".equals(delimiter) || "TAB".equalsIgnoreCase(delimiter)) return '\t';
        return delimiter.charAt(0);
    }

    private static String normalizeNodeType(String nodeType) {
        if (nodeType == null || nodeType.isBlank()) return "ACCOUNT";
        String upper = nodeType.trim().toUpperCase(Locale.ROOT);
        if (!VALID_NODE_TYPES.contains(upper)) {
            throw new ApiExceptions.BadRequestException(
                    "Invalid nodeType '" + nodeType + "'. Allowed: " + VALID_NODE_TYPES);
        }
        return upper;
    }

    private static String asOptionalString(Object o) {
        if (o == null) return null;
        String s = o.toString().trim();
        return s.isEmpty() ? null : s;
    }

    private static String stripExtension(String filename) {
        String lower = filename.toLowerCase(Locale.ROOT);
        if (lower.endsWith(".csv.gz")) return filename.substring(0, filename.length() - 7);
        int dot = filename.lastIndexOf('.');
        return dot > 0 ? filename.substring(0, dot) : filename;
    }

    private static String slugify(String input) {
        String cleaned = input.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]+", "-").replaceAll("(^-|-$)", "");
        return cleaned.isEmpty() ? "dataset" : cleaned.substring(0, Math.min(120, cleaned.length()));
    }

    private static void deleteQuietly(Path path) {
        try {
            if (path != null) Files.deleteIfExists(path);
        } catch (IOException ignored) {
        }
    }

    private record QualityScores(
            BigDecimal qualityScore,
            BigDecimal completenessScore,
            BigDecimal validityScore,
            BigDecimal uniquenessScore
    ) {
    }

    private record ErrorRecord(long rowNumber, String errorCode, String severity, String message, String rawSnippet) {
    }

    private record StreamedEdge(
            int sourceIdx,
            int targetIdx,
            String relationshipType,
            Short edgeSign,
            Double weight,
            Long eventStep,
            boolean duplicate
    ) {
    }

    private record EdgeBatchItem(
            UUID datasetId,
            long sourceNodeId,
            long targetNodeId,
            int sourceNodeIndex,
            int targetNodeIndex,
            String relationshipType,
            Short edgeSign,
            Double weight,
            Long eventStep,
            boolean duplicate
    ) {
    }

    private static final class ValidationAccumulator {
        final Map<String, Integer> nodeToIndex = new LinkedHashMap<>();
        final List<String> orderedExternalIds = new ArrayList<>();
        final Set<Long> seenDirectedEdges = new HashSet<>();
        final Set<Long> seenUndirectedEdges = new HashSet<>();
        final List<ErrorRecord> recordedErrors = new ArrayList<>();
        final int maxStoredErrors;

        int[] inDegree = new int[256];
        int[] outDegree = new int[256];
        int[] undirectedDegree = new int[256];

        long totalRows = 0;
        long acceptedRows = 0;
        long rejectedRows = 0;
        long duplicateDirectedRows = 0;
        long collapsedUndirectedRows = 0;
        long selfLoopRows = 0;
        long missingIdentifierRows = 0;
        long malformedRows = 0;

        ValidationAccumulator(int maxStoredErrors) {
            this.maxStoredErrors = maxStoredErrors;
        }

        int getOrCreateVertex(String extId) {
            Integer existing = nodeToIndex.get(extId);
            if (existing != null) {
                return existing;
            }
            int idx = orderedExternalIds.size();
            nodeToIndex.put(extId, idx);
            orderedExternalIds.add(extId);
            ensureDegreeCapacity(idx + 1);
            return idx;
        }

        void incrementDegrees(int u, int v, boolean isNewUndirected) {
            outDegree[u]++;
            inDegree[v]++;
            if (isNewUndirected) {
                undirectedDegree[u]++;
                undirectedDegree[v]++;
            }
        }

        int isolatedNodeCount() {
            int iso = 0;
            for (int i = 0; i < orderedExternalIds.size(); i++) {
                if (undirectedDegree[i] == 0) iso++;
            }
            return iso;
        }

        void recordError(long rowNum, String code, String severity, String message, String snippet) {
            if (recordedErrors.size() < maxStoredErrors) {
                recordedErrors.add(new ErrorRecord(rowNum, code, severity, message, snippet));
            }
        }

        private void ensureDegreeCapacity(int needed) {
            if (needed <= inDegree.length) return;
            int next = Math.max(needed, inDegree.length * 2);
            inDegree = Arrays.copyOf(inDegree, next);
            outDegree = Arrays.copyOf(outDegree, next);
            undirectedDegree = Arrays.copyOf(undirectedDegree, next);
        }
    }
}
