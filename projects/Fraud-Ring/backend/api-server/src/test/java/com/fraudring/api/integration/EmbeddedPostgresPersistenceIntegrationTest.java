package com.fraudring.api.integration;

import com.zaxxer.hikari.HikariConfig;
import com.zaxxer.hikari.HikariDataSource;
import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;

import javax.sql.DataSource;
import java.io.IOException;

/**
 * Executes the complete PostgreSQL 16 persistence, Flyway V1/V2 migration, Hibernate
 * schema validation, constraint, and PL/pgSQL immutability trigger suite against a
 * real PostgreSQL 16 server binary (zero H2 mocking) even when Docker Desktop is stopped.
 */
@SpringBootTest
@Import(EmbeddedPostgresPersistenceIntegrationTest.EmbeddedPostgresConfig.class)
class EmbeddedPostgresPersistenceIntegrationTest extends AbstractPersistenceFoundationIntegrationTest {

    @TestConfiguration
    static class EmbeddedPostgresConfig {

        @Bean(destroyMethod = "close")
        EmbeddedPostgres embeddedPostgres() throws IOException {
            return EmbeddedPostgres.builder().start();
        }

        /**
         * Depends on {@link EmbeddedPostgres} so Spring closes the HikariCP pool
         * BEFORE shutting down the PostgreSQL 16 process (preventing pg_ctl wait hangs).
         */
        @Bean(destroyMethod = "close")
        @Primary
        DataSource dataSource(EmbeddedPostgres embeddedPostgres) {
            HikariConfig cfg = new HikariConfig();
            cfg.setJdbcUrl(embeddedPostgres.getJdbcUrl("postgres", "postgres"));
            cfg.setUsername("postgres");
            cfg.setPassword("postgres");
            cfg.setMaximumPoolSize(4);
            return new HikariDataSource(cfg);
        }
    }
}
