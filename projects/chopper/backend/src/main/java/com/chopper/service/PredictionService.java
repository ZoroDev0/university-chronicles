package com.chopper.service;

import com.chopper.client.MlServiceClient;
import com.chopper.config.ChopperProperties;
import com.chopper.dto.PredictionDtos.*;
import com.chopper.entity.PredictionRecord;
import com.chopper.exception.Exceptions.MlServiceException;
import com.chopper.exception.Exceptions.NotFoundException;
import com.chopper.repository.PredictionRecordRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;

/** Orchestrates a prediction: validate (bean validation) -> ML service -> optional persistence. */
@Service
public class PredictionService {

    private final MlServiceClient ml;
    private final PredictionRecordRepository records;
    private final ChopperProperties props;
    private final ObjectMapper json;

    public PredictionService(MlServiceClient ml, PredictionRecordRepository records, ChopperProperties props, ObjectMapper json) {
        this.ml = ml;
        this.records = records;
        this.props = props;
        this.json = json;
    }

    @Transactional
    public PredictionResponse predict(PredictionRequest request) {
        int topK = request.topK() == null ? 8 : request.topK();
        MlPrediction result = ml.predict(new MlPredictRequest(request.model(), request.features(), topK));
        if (result == null) {
            throw new MlServiceException("Empty response from ML service");
        }
        Long id = persist(result, request.features());
        return toResponse(result, id, props.disclaimer());
    }

    @Transactional
    public BatchPredictionResponse predictBatch(BatchPredictionRequest request) {
        MlBatchResponse res = ml.predictBatch(new MlBatchRequest(request.model(), request.records(), request.includeExplanations(), 3));
        if (res == null || res.results() == null) {
            throw new MlServiceException("Empty response from ML service");
        }
        List<PredictionResponse> out = new java.util.ArrayList<>();
        for (int i = 0; i < res.results().size(); i++) {
            MlPrediction p = res.results().get(i);
            out.add(toResponse(p, persist(p, request.records().get(i)), null));
        }
        return new BatchPredictionResponse(res.modelName(), out.size(), out, props.disclaimer());
    }

    private Long persist(MlPrediction p, Object inputs) {
        if (!props.predictions().historyEnabled()) {
            return null;
        }
        PredictionRecord rec = new PredictionRecord(p.modelName(), p.modelVersion(), p.predictedClass(), p.probability(), p.threshold());
        if (p.explanation() != null && p.explanation().contributions() != null) {
            List<Map<String, Object>> top = p.explanation().contributions().stream().limit(3)
                    .map(c -> Map.<String, Object>of("feature", c.feature(), "shap_value", c.shapValue()))
                    .toList();
            rec.setTopFeatures(json.writeValueAsString(top));
        }
        if (props.predictions().storeInputs()) {
            rec.setInputFeatures(json.writeValueAsString(inputs));
        }
        return records.save(rec).getId();
    }

    static PredictionResponse toResponse(MlPrediction p, Long id, String disclaimer) {
        ExplanationDto ex = null;
        if (p.explanation() != null) {
            MlExplanation e = p.explanation();
            ex = new ExplanationDto(e.method(), e.explainer(), e.outputSpace(), e.baseValue(), e.explainedOutput(),
                    e.contributions().stream().map(c -> new ContributionDto(c.feature(), c.value(), c.shapValue(), c.direction())).toList(),
                    e.text(), e.note());
        }
        return new PredictionResponse(id, OffsetDateTime.now(), p.modelName(), p.displayName(), p.modelVersion(),
                p.predictedClass(), p.predictedLabel(), p.probability(), p.threshold(), p.calibrationMethod(),
                p.featuresTreatedAsMissing(), ex, disclaimer);
    }

    @Transactional(readOnly = true)
    public Page<PredictionHistoryItem> history(int page, int size) {
        return records.findAllByOrderByCreatedAtDesc(PageRequest.of(page, Math.min(size, 100)))
                .map(PredictionService::toItem);
    }

    @Transactional(readOnly = true)
    public PredictionHistoryItem get(long id) {
        return records.findById(id).map(PredictionService::toItem)
                .orElseThrow(() -> new NotFoundException("Prediction record " + id + " not found"));
    }

    @Transactional
    public long deleteAll() {
        long n = records.count();
        records.deleteAllInBatch();
        return n;
    }

    private static PredictionHistoryItem toItem(PredictionRecord r) {
        return new PredictionHistoryItem(r.getId(), r.getCreatedAt(), r.getModelName(), r.getModelVersion(),
                r.getPredictedClass(), r.getProbability(), r.getThreshold(), r.getTopFeatures());
    }
}
