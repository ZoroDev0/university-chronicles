# ---- Build stage -------------------------------------------------------------------------------------------
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /src
COPY pom.xml .
RUN mvn -B -q dependency:go-offline
COPY src ./src
RUN mvn -B -q package -DskipTests

# ---- Runtime stage -----------------------------------------------------------------------------------------
FROM eclipse-temurin:21-jre
WORKDIR /app
RUN useradd --system --uid 10001 cinemora && mkdir -p /app/uploads && chown -R cinemora /app
COPY --from=build /src/target/cinemora-backend.jar app.jar
USER cinemora
ENV SPRING_PROFILES_ACTIVE=prod \
    SERVER_PORT=8080 \
    UPLOADS_DIR=/app/uploads \
    JAVA_OPTS="-XX:MaxRAMPercentage=75"
EXPOSE 8080
ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -jar /app/app.jar"]
