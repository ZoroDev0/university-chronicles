package com.fraudring.api.system.service;

import com.fraudring.api.config.AppProperties;
import org.springframework.boot.SpringBootVersion;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.lang.management.ManagementFactory;
import java.lang.management.RuntimeMXBean;
import java.lang.management.ThreadMXBean;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Captures authentic hardware, JVM, Spring Boot, and PostgreSQL runtime environment
 * metadata plus ThreadMXBean thread-allocation measurement capability.
 */
@Service
public class RuntimeEnvironmentService {

    private final AppProperties appProperties;
    private final JdbcTemplate jdbcTemplate;

    public RuntimeEnvironmentService(AppProperties appProperties, JdbcTemplate jdbcTemplate) {
        this.appProperties = appProperties;
        this.jdbcTemplate = jdbcTemplate;
    }

    public boolean isThreadAllocationSupported() {
        ThreadMXBean bean = ManagementFactory.getThreadMXBean();
        if (bean instanceof com.sun.management.ThreadMXBean sunBean) {
            return sunBean.isThreadAllocatedMemorySupported() && sunBean.isThreadAllocatedMemoryEnabled();
        }
        return false;
    }

    /**
     * Returns cumulative bytes allocated by the current thread, or -1 if unsupported by JVM.
     */
    public long currentThreadAllocatedBytes() {
        ThreadMXBean bean = ManagementFactory.getThreadMXBean();
        if (bean instanceof com.sun.management.ThreadMXBean sunBean && sunBean.isThreadAllocatedMemorySupported()) {
            if (!sunBean.isThreadAllocatedMemoryEnabled()) {
                try {
                    sunBean.setThreadAllocatedMemoryEnabled(true);
                } catch (UnsupportedOperationException | SecurityException ignored) {
                    return -1L;
                }
            }
            return sunBean.getCurrentThreadAllocatedBytes();
        }
        return -1L;
    }

    public Map<String, Object> captureEnvironmentMetadata() {
        Runtime rt = Runtime.getRuntime();
        RuntimeMXBean runtimeMx = ManagementFactory.getRuntimeMXBean();

        long physicalRamBytes = -1L;
        if (ManagementFactory.getOperatingSystemMXBean() instanceof com.sun.management.OperatingSystemMXBean osBean) {
            physicalRamBytes = osBean.getTotalMemorySize();
        }

        String postgresVersion = "unknown";
        try {
            String v = jdbcTemplate.queryForObject("SELECT version()", String.class);
            if (v != null) postgresVersion = v;
        } catch (Exception ignored) {
        }

        Map<String, Object> env = new LinkedHashMap<>();
        env.put("environmentTarget", appProperties.getEnvironmentTarget());
        env.put("osName", System.getProperty("os.name"));
        env.put("osVersion", System.getProperty("os.version"));
        env.put("osArch", System.getProperty("os.arch"));
        env.put("availableProcessors", rt.availableProcessors());
        env.put("totalPhysicalRamBytes", physicalRamBytes);
        env.put("jvmMaxHeapBytes", rt.maxMemory());
        env.put("javaVersion", System.getProperty("java.version"));
        env.put("javaVendor", System.getProperty("java.vendor"));
        env.put("jvmName", runtimeMx.getVmName());
        env.put("jvmArguments", sanitizeJvmArgs(runtimeMx.getInputArguments()));
        env.put("springBootVersion", SpringBootVersion.getVersion());
        env.put("postgresVersion", postgresVersion);
        env.put("threadAllocatedBytesSupported", isThreadAllocationSupported());
        env.put("benchmarkWorkerConcurrency", 1);
        env.put("benchmarkMaxQueuedJobs", appProperties.getBenchmark().getMaxQueuedJobs());
        env.put("explorerHardMaxNodes", appProperties.getExplorer().getHardMaxNodes());
        env.put("explorerHardMaxEdges", appProperties.getExplorer().getHardMaxEdges());
        return env;
    }

    private static List<String> sanitizeJvmArgs(List<String> args) {
        // Never leak environment secrets or passwords if passed via -D flags
        return args.stream()
                .filter(a -> !a.toLowerCase().contains("password")
                        && !a.toLowerCase().contains("secret")
                        && !a.toLowerCase().contains("token"))
                .toList();
    }
}
