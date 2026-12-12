package com.fraudring.api.integration;

import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

/**
 * Docker Testcontainers PostgreSQL 16 integration test suite.
 * Executes automatically whenever a Docker daemon is available; gracefully skips
 * when Docker Desktop is stopped while {@link EmbeddedPostgresPersistenceIntegrationTest}
 * validates the exact same test contract against real PostgreSQL 16 binaries.
 */
@SpringBootTest
@Testcontainers(disabledWithoutDocker = true)
class PersistenceFoundationIntegrationTest extends AbstractPersistenceFoundationIntegrationTest {

    @Container
    @ServiceConnection
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:16-alpine");
}
