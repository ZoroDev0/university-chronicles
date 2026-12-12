package com.fraudring.api.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;

/**
 * Single-worker bounded executor for async benchmarks so only one benchmark runs at a time
 * (preventing CPU contention that would distort timing measurements) while rejecting
 * excess submissions cleanly with HTTP 429.
 */
@Configuration
public class AsyncBenchmarkConfig {

    @Bean(name = "benchmarkExecutor", destroyMethod = "shutdownNow")
    public ThreadPoolExecutor benchmarkExecutor(AppProperties properties) {
        int queueCap = Math.max(1, properties.getBenchmark().getMaxQueuedJobs());
        return new ThreadPoolExecutor(
                1,
                1,
                0L,
                TimeUnit.MILLISECONDS,
                new ArrayBlockingQueue<>(queueCap),
                r -> {
                    Thread t = new Thread(r, "fraudring-benchmark-worker");
                    t.setDaemon(true);
                    return t;
                },
                new ThreadPoolExecutor.AbortPolicy()
        );
    }
}
