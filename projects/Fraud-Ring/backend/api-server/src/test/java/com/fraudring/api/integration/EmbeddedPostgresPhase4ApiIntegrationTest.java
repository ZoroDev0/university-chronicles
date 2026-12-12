package com.fraudring.api.integration;

import com.zaxxer.hikari.HikariConfig;
import com.zaxxer.hikari.HikariDataSource;
import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;

import javax.sql.DataSource;
import java.io.IOException;

@SpringBootTest
@AutoConfigureMockMvc
@Import(EmbeddedPostgresPhase4ApiIntegrationTest.EmbeddedPgConfig.class)
class EmbeddedPostgresPhase4ApiIntegrationTest extends AbstractPhase4EndToEndApiIntegrationTest {

    @TestConfiguration
    static class EmbeddedPgConfig {
        @Bean(destroyMethod = "close")
        EmbeddedPostgres embeddedPostgres() throws IOException {
            return EmbeddedPostgres.builder().start();
        }

        @Bean(destroyMethod = "close")
        @Primary
        DataSource dataSource(EmbeddedPostgres pg) {
            HikariConfig cfg = new HikariConfig();
            cfg.setJdbcUrl(pg.getJdbcUrl("postgres", "postgres"));
            cfg.setUsername("postgres");
            cfg.setPassword("postgres");
            cfg.setMaximumPoolSize(6);
            return new HikariDataSource(cfg);
        }
    }
}
