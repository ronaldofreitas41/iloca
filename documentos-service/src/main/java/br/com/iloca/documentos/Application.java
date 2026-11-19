package br.com.iloca.documentos;

import io.micronaut.runtime.Micronaut;

/** documentos-service — PDFs, fotos, anexos (S3/MinIO) + metadados. */
public class Application {

    public static void main(String[] args) {
        Micronaut.run(Application.class, args);
    }
}
