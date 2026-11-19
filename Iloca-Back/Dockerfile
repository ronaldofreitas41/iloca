# Build de qualquer módulo:  docker build --build-arg MODULE=cadastros-service -t iloca/cadastros-service .
FROM maven:3.9-eclipse-temurin-25 AS build
ARG MODULE
WORKDIR /src
COPY . .
RUN mvn -B -q -pl ${MODULE} -am package -DskipTests

FROM eclipse-temurin:25-jre
ARG MODULE
WORKDIR /app
COPY --from=build /src/${MODULE}/target/${MODULE}-0.1.jar app.jar
ENTRYPOINT ["java", "-jar", "app.jar"]
