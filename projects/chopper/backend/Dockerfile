# Build context = repository root (Flyway migrations live in database/migrations)
FROM eclipse-temurin:21-jdk AS build
WORKDIR /build
COPY backend/.mvn backend/.mvn
COPY backend/mvnw backend/pom.xml backend/
RUN sed -i "s/\r$//" backend/mvnw && chmod +x backend/mvnw && cd backend && ./mvnw -q -B dependency:go-offline
COPY database database
COPY backend/src backend/src
RUN cd backend && ./mvnw -q -B package -DskipTests

FROM eclipse-temurin:21-jre
RUN apt-get update && apt-get install -y --no-install-recommends curl && rm -rf /var/lib/apt/lists/* && useradd -r chopper
WORKDIR /app
COPY --from=build /build/backend/target/chopper-backend-1.0.0.jar app.jar
USER chopper
EXPOSE 8080
HEALTHCHECK --interval=15s --timeout=5s --start-period=60s --retries=5 CMD curl -fs http://localhost:8080/actuator/health/liveness || exit 1
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75", "-jar", "/app/app.jar"]
