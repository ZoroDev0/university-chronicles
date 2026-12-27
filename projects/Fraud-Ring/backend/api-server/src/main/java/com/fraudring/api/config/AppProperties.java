package com.fraudring.api.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

import java.util.Arrays;
import java.util.List;

@Configuration
@ConfigurationProperties(prefix = "fraudring")
public class AppProperties {

    private String environmentTarget = "LOCAL";
    private Cors cors = new Cors();
    private Ingestion ingestion = new Ingestion();
    private Explorer explorer = new Explorer();
    private Benchmark benchmark = new Benchmark();
    private Admin admin = new Admin();

    public String getEnvironmentTarget() { return environmentTarget; }
    public void setEnvironmentTarget(String environmentTarget) { this.environmentTarget = environmentTarget; }
    public Cors getCors() { return cors; }
    public void setCors(Cors cors) { this.cors = cors; }
    public Ingestion getIngestion() { return ingestion; }
    public void setIngestion(Ingestion ingestion) { this.ingestion = ingestion; }
    public Explorer getExplorer() { return explorer; }
    public void setExplorer(Explorer explorer) { this.explorer = explorer; }
    public Benchmark getBenchmark() { return benchmark; }
    public void setBenchmark(Benchmark benchmark) { this.benchmark = benchmark; }
    public Admin getAdmin() { return admin; }
    public void setAdmin(Admin admin) { this.admin = admin; }

    /** Write protection for hosted demos; see WriteGuardFilter. */
    public static class Admin {
        private String token = "";
        private String protectWrites = "";
        public String getToken() { return token; }
        public void setToken(String token) { this.token = token; }
        public String getProtectWrites() { return protectWrites; }
        public void setProtectWrites(String protectWrites) { this.protectWrites = protectWrites; }
    }

    public static class Cors {
        private String allowedOrigins = "http://localhost:4200,http://127.0.0.1:4200";
        public String getAllowedOrigins() { return allowedOrigins; }
        public void setAllowedOrigins(String allowedOrigins) { this.allowedOrigins = allowedOrigins; }
        public List<String> allowedOriginList() {
            return Arrays.stream(allowedOrigins.split(",")).map(String::trim).filter(s -> !s.isEmpty()).toList();
        }
    }

    public static class Ingestion {
        private String stagingDir = System.getProperty("java.io.tmpdir") + "/fraud-ring-staging";
        private int maxStoredErrors = 5000;
        private int jdbcBatchSize = 5000;
        public String getStagingDir() { return stagingDir; }
        public void setStagingDir(String stagingDir) { this.stagingDir = stagingDir; }
        public int getMaxStoredErrors() { return maxStoredErrors; }
        public void setMaxStoredErrors(int maxStoredErrors) { this.maxStoredErrors = maxStoredErrors; }
        public int getJdbcBatchSize() { return jdbcBatchSize; }
        public void setJdbcBatchSize(int jdbcBatchSize) { this.jdbcBatchSize = jdbcBatchSize; }
    }

    public static class Explorer {
        private int defaultMaxNodes = 250;
        private int hardMaxNodes = 1500;
        private int defaultMaxEdges = 500;
        private int hardMaxEdges = 3000;
        public int getDefaultMaxNodes() { return defaultMaxNodes; }
        public void setDefaultMaxNodes(int defaultMaxNodes) { this.defaultMaxNodes = defaultMaxNodes; }
        public int getHardMaxNodes() { return hardMaxNodes; }
        public void setHardMaxNodes(int hardMaxNodes) { this.hardMaxNodes = hardMaxNodes; }
        public int getDefaultMaxEdges() { return defaultMaxEdges; }
        public void setDefaultMaxEdges(int defaultMaxEdges) { this.defaultMaxEdges = defaultMaxEdges; }
        public int getHardMaxEdges() { return hardMaxEdges; }
        public void setHardMaxEdges(int hardMaxEdges) { this.hardMaxEdges = hardMaxEdges; }
    }

    public static class Benchmark {
        private int maxQueuedJobs = 4;
        private int maxRepetitions = 50;
        private int maxWarmupIterations = 10;
        public int getMaxQueuedJobs() { return maxQueuedJobs; }
        public void setMaxQueuedJobs(int maxQueuedJobs) { this.maxQueuedJobs = maxQueuedJobs; }
        public int getMaxRepetitions() { return maxRepetitions; }
        public void setMaxRepetitions(int maxRepetitions) { this.maxRepetitions = maxRepetitions; }
        public int getMaxWarmupIterations() { return maxWarmupIterations; }
        public void setMaxWarmupIterations(int maxWarmupIterations) { this.maxWarmupIterations = maxWarmupIterations; }
    }
}
