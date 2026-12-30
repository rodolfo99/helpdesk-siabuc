FROM maven:3.10.2-eclipse-temurin-25-alpine AS build
WORKDIR /build
COPY pom.xml mvn-retry ./
RUN sh mvn-retry dependency:go-offline
COPY src ./src
RUN sh mvn-retry package

FROM eclipse-temurin:25-jre-alpine
RUN apk upgrade --no-cache
RUN addgroup -S -g 10001 app && adduser -S -u 10001 -G app app
WORKDIR /app
COPY --from=build --chown=app:app /build/target/siabuc-helpdesk-1.9.5.jar app.jar
USER app
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
