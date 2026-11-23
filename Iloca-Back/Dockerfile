FROM eclipse-temurin:25-jre

ARG MODULE

WORKDIR /app

COPY ${MODULE}/target/${MODULE}-0.1.jar app.jar

ENV JAVA_OPTS="-XX:+UseSerialGC -Xms48m -Xmx128m -XX:MaxMetaspaceSize=160m -XX:ReservedCodeCacheSize=48m -XX:MaxDirectMemorySize=32m -Xss512k -XX:TieredStopAtLevel=1 -XX:+ExitOnOutOfMemoryError"

ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -jar app.jar"]
