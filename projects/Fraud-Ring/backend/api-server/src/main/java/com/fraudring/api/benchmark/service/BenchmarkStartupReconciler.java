package com.fraudring.api.benchmark.service;

import com.fraudring.api.experiment.model.ExperimentEntity;
import com.fraudring.api.experiment.model.ExperimentStatus;
import com.fraudring.api.experiment.repository.ExperimentRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

/**
 * Restart-safe reconciler that transitions any orphaned QUEUED or RUNNING experiments
 * left behind by a container crash or deployment restart to INTERRUPTED, automatically
 * releasing PostgreSQL V2 active-experiment dataset locks.
 */
@Component
public class BenchmarkStartupReconciler {

    private static final Logger log = LoggerFactory.getLogger(BenchmarkStartupReconciler.class);

    private final ExperimentRepository experimentRepository;

    public BenchmarkStartupReconciler(ExperimentRepository experimentRepository) {
        this.experimentRepository = experimentRepository;
    }

    @EventListener(ApplicationReadyEvent.class)
    @Transactional
    public int reconcileInterruptedExperiments() {
        List<ExperimentEntity> orphaned = experimentRepository.findByStatusIn(
                List.of(ExperimentStatus.QUEUED, ExperimentStatus.RUNNING));
        if (orphaned.isEmpty()) {
            return 0;
        }
        Instant now = Instant.now();
        for (ExperimentEntity exp : orphaned) {
            exp.setStatus(ExperimentStatus.INTERRUPTED);
            exp.setErrorMessage("Experiment interrupted by application restart before completion; dataset lock released.");
            exp.setCompletedAt(now);
        }
        experimentRepository.saveAllAndFlush(orphaned);
        log.warn("Reconciled {} orphaned QUEUED/RUNNING experiment(s) to INTERRUPTED on startup.", orphaned.size());
        return orphaned.size();
    }
}
