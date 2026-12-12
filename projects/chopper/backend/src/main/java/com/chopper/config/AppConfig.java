package com.chopper.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.web.client.RestClient;

import java.net.http.HttpClient;

@Configuration
@EnableConfigurationProperties({ChopperProperties.class, AiProperties.class})
public class AppConfig {

    /** RestClient for the Python ML service with explicit connect/read timeouts. */
    @Bean
    RestClient mlRestClient(RestClient.Builder builder, ChopperProperties props) {
        HttpClient http = HttpClient.newBuilder()
                .connectTimeout(props.mlService().connectTimeout())
                .version(HttpClient.Version.HTTP_1_1)
                .build();
        JdkClientHttpRequestFactory factory = new JdkClientHttpRequestFactory(http);
        factory.setReadTimeout(props.mlService().readTimeout());
        return builder.baseUrl(props.mlService().baseUrl()).requestFactory(factory).build();
    }

    @Bean
    OpenAPI chopperOpenApi(ChopperProperties props) {
        return new OpenAPI().info(new Info()
                .title("CHOPPER Backend API")
                .version("1.0.0")
                .description("Main backend / API gateway of CHOPPER — Explainable Diabetes Risk Intelligence Platform. "
                        + props.disclaimer())
                .license(new License().name("Academic use")));
    }
}
