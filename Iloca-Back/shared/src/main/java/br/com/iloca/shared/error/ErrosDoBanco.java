package br.com.iloca.shared.error;

import io.micronaut.http.HttpResponse;
import io.micronaut.http.HttpStatus;

import java.sql.SQLException;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Traduz a recusa do banco (SQLState do PostgreSQL) em resposta clara, sem vazar tabela ou SQL. */
final class ErrosDoBanco {

    private static final Pattern TAMANHO = Pattern.compile("character varying\\((\\d+)\\)");

    private ErrosDoBanco() {}

    /** Devolve null quando a falha não é culpa do dado enviado (continua sendo erro do servidor). */
    static HttpResponse<ErroResponse> responder(Throwable erro) {
        for (Throwable t = erro; t != null; t = t.getCause()) {
            if (!(t instanceof SQLException sql) || sql.getSQLState() == null) continue;
            return switch (sql.getSQLState()) {
                case "22001" -> {
                    Matcher m = TAMANHO.matcher(String.valueOf(sql.getMessage()));
                    yield resposta(HttpStatus.BAD_REQUEST, m.find()
                            ? "Um dos campos de texto passou do limite de " + m.group(1) + " caracteres."
                            : "Um dos campos de texto passou do tamanho permitido.");
                }
                case "22003" -> resposta(HttpStatus.BAD_REQUEST, "Um dos valores numéricos é maior que o permitido.");
                case "22007", "22008" -> resposta(HttpStatus.BAD_REQUEST, "Uma das datas informadas é inválida.");
                case "22021" -> resposta(HttpStatus.BAD_REQUEST, "O texto contém caracteres inválidos.");
                case "23502" -> resposta(HttpStatus.BAD_REQUEST, "Há um campo obrigatório não preenchido.");
                case "23503", "23505", "23514" ->
                        resposta(HttpStatus.CONFLICT, "Operação não permitida: valor duplicado ou registro vinculado a outros.");
                default -> null;
            };
        }
        return null;
    }

    private static HttpResponse<ErroResponse> resposta(HttpStatus status, String mensagem) {
        return HttpResponse.<ErroResponse>status(status).body(new ErroResponse(mensagem));
    }
}
