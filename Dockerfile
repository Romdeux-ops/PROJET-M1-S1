# syntax=docker/dockerfile:1
#
# Image unique : l'API Spring Boot ET l'application React (servie par Spring, voir SpaResourceConfig).
# Une adresse, pas de CORS, un seul service a deployer.
#
#   docker build -t fitcoach .
#   docker run -p 8080:8080 -e JWT_SECRET=... -e DB_HOST=... -e DB_PASSWORD=... fitcoach

# ---- 1. Frontend --------------------------------------------------------------------------------------------
FROM node:22-alpine AS frontend
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
# VITE_API_URL vide : l'application appelle l'API sur sa propre adresse.
RUN npm run build

# ---- 2. Backend ---------------------------------------------------------------------------------------------
FROM eclipse-temurin:21-jdk AS backend
WORKDIR /app
COPY gradlew settings.gradle build.gradle ./
COPY gradle gradle
# Dependances d'abord : cette couche n'est reconstruite que si build.gradle change.
RUN chmod +x gradlew && ./gradlew --no-daemon dependencies > /dev/null 2>&1 || true
COPY src src
COPY --from=frontend /app/frontend/dist src/main/resources/static
# Les tests tournent en integration continue, pas dans la construction de l'image.
RUN ./gradlew --no-daemon bootJar -x test \
    && cp "$(ls build/libs/*.jar | grep -v plain | head -n 1)" /app/fitcoach.jar

# ---- 3. Execution -------------------------------------------------------------------------------------------
FROM eclipse-temurin:21-jre
RUN groupadd --system app && useradd --system --gid app --home-dir /app --shell /usr/sbin/nologin app \
    && mkdir -p /data/uploads && chown -R app:app /data
WORKDIR /app
COPY --from=backend --chown=app:app /app/fitcoach.jar /app/fitcoach.jar

ENV SPRING_PROFILES_ACTIVE=prod \
    UPLOADS_DIR=/data/uploads \
    JAVA_OPTS="-XX:MaxRAMPercentage=75 -XX:+ExitOnOutOfMemoryError"

# Les fichiers envoyes (avatars, images de publications) vivent ici : monter un volume pour qu'ils survivent
# aux redemarrages.
VOLUME /data/uploads
EXPOSE 8080
USER app

HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
    CMD ["sh", "-c", "wget -qO- http://localhost:${PORT:-8080}/actuator/health/readiness | grep -q UP || exit 1"]

ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -jar /app/fitcoach.jar"]
