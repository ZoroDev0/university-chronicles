package com.chopper.service;

import com.chopper.dto.PredictionDtos.MlPrediction;
import com.chopper.dto.PredictionDtos.PredictionResponse;

/** Exposes the package-private mapper to tests in other packages. */
public final class PredictionServiceTestAccess {

    private PredictionServiceTestAccess() {
    }

    public static PredictionResponse response(MlPrediction p, Long id) {
        return PredictionService.toResponse(p, id, "Notice: test");
    }
}
