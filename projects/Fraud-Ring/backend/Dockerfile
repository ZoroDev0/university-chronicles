# syntax=docker/dockerfile:1.7
# Multi-stage production Dockerfile for Fraud-Ring Spring Boot API Server (Railway-ready)

FROM maven:3.9.9-eclipse-temurin-21-alpine AS builder
WORKDIR /build

# Copy reactor POMs first for layer caching
COPY pom.xml ./
COPY graph-core/pom.xml graph-core/pom.xml
COPY api-server/pom.xml api-server/pom.xml
COPY benchmarks-jmh/pom.xml benchmarks-jmh/pom.xml

# Copy source code
COPY graph-core/src graph-core/src
COPY api-server/src api-server/src
COPY benchmarks-jmh/src benchmarks-jmh/src

# Build executable Spring Boot fat JAR for api-server (and required graph-core)
RUN mvn -B -pl api-server -am package -DskipTests

FROM eclipse-temurin:21-jre-alpine AS runtime
WORKDIR /app

# Create non-root runtime user and staging directory
RUN addgroup -S appgroup && adduser -S appuser -G appgroup \
    && mkdir -p /tmp/fraud-ring-staging \
    && chown -R appuser:appgroup /app /tmp/fraud-ring-staging

COPY --from=builder --chown=appuser:appgroup /build/api-server/target/api-server-*.jar /app/app.jar

USER appuser

ENV PORT=8080
ENV FRAUDRING_ENV_TARGET=RAILWAY
ENV JAVA_OPTS="-XX:MaxRAMPercentage=75.0 -XX:+UseG1GC -Djava.security.egd=file:/dev/./urandom"

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=45s --retries=3 \
  CMD wget -qO- "http://127.0.0.1:${PORT}/actuator/health" | grep -q '"status":"UP"' || exit 1

ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -Dserver.port=${PORT} -jar /app/app.jar"]
