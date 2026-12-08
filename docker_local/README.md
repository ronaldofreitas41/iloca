# Ambiente local (Docker)

Sobe tudo para testar: PostgreSQL descartável, Kafka, MinIO, os 8 serviços, o gateway e o front.
Não precisa de Java, Maven nem Node na máquina: tudo é compilado dentro do Docker.

```bash
cd docker_local
docker compose up -d --build   # 1ª vez, ou depois de mudar o código (compila de novo)
docker compose up -d           # demais vezes
```

| O quê | Endereço |
|---|---|
| Sistema (front) | http://localhost:3000 |
| Gateway / API | http://localhost:8080 |
| Console do MinIO | http://localhost:9001 (iloca / iloca-secret) |
| PostgreSQL | localhost:5433, banco `iloca_bd`, usuário `iloca_bd`, senha `iloca-local` |

## Primeiro acesso

O banco começa vazio. Entre com o **SUPER_ADMIN** `admin` / `Admin@local123`. Ele só administra empresas:
cadastre uma empresa e um usuário ADMIN dela e entre com esse usuário para usar o sistema.

## Comandos úteis

```bash
docker compose ps                          # situação dos containers
docker compose logs -f comercial-service   # logs de um serviço
docker compose up -d --build front         # recompila só o front
docker compose down                        # para tudo (mantém o banco)
docker compose down -v                     # para tudo e ZERA o banco e os arquivos
```

Para trocar senhas/portas, copie `.env.example` para `.env` nesta pasta.

## Testar pelo celular (leitura de boleto)

1. Crie um `.env` nesta pasta com `FRONT_BIND=0.0.0.0` e rode `docker compose up -d front`.
2. Descubra o IP do PC (`ipconfig`, "Endereço IPv4", ex.: 192.168.0.15) e, no celular na mesma rede Wi-Fi,
   abra `http://192.168.0.15:3000`. Se não abrir, libere a porta 3000 no Firewall do Windows (rede privada).
3. Em `http://` o navegador só permite **"Fotografar código de barras"**. O botão **"Ler com a câmera"**
   (ao vivo) só aparece em HTTPS (produção) ou em `localhost`.
