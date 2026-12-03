package br.com.iloca.cadastros.common.configuracao;

import io.micronaut.core.annotation.Nullable;
import io.micronaut.serde.annotation.Serdeable;

/** Cadastro do módulo Consultas (atalhos e trechos) em JSON; o conteúdo é montado e lido pela tela. */
@Serdeable
public record ConsultasDTO(@Nullable String valor) {}
