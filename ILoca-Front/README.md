# Iloca — Front-end

Next.js 16 (App Router) + React 19 + Tailwind. Conversa **somente com o gateway** do back-end (`Iloca-Back`).

## Como rodar

```bash
cp .env.example .env.local          # API_URL=http://localhost:8080 (gateway do back-end)
pnpm install
pnpm dev                            # http://localhost:3000
# produção:  pnpm build && pnpm start
```

Antes, suba o back-end (veja o README do `Iloca-Back`): Postgres, Kafka, os serviços e o gateway em `:8080`.

## Acesso e sessão

| Quem | Vê |
|---|---|
| Visitante (sem login) | só a **apresentação** (`/`) e o **login** (`/login`) |
| Logado | o painel (`/dashboard`) e as demais telas, conforme o perfil |

- Qualquer outra página sem login redireciona para `/login` (e volta para a tela pedida depois de entrar). Isso é feito em `proxy.ts`.
- **A sessão vale até as 00:00** (fuso `America/Sao_Paulo`, configurável no back-end por `JWT_FUSO`). Depois disso é preciso entrar de novo.
- Ao **entrar no site com a sessão vencida** (em qualquer página, inclusive a apresentação), o visitante vai para o login com o aviso *"Sua sessão expirou"*. Quem nunca entrou, ou saiu pelo botão **Sair**, vê a apresentação normalmente.
- Com a tela aberta, ao bater 00:00 (ou se qualquer chamada voltar `401`) o site leva ao login automaticamente.
- Páginas protegidas são servidas com `Cache-Control: no-store`: depois do logout, o botão "voltar" não as mostra.
- Abrir o sistema em outra aba funciona: o usuário da sessão é restaurado (`components/ui/sessao-guard.tsx`).

### Como a autenticação funciona

```
navegador ──/api/*──► Next (app/api/[...path]/route.ts) ──Authorization: Bearer──► gateway :8080
   cookie HttpOnly mh3_token  ◄── (no login o token vai para o cookie; o JavaScript nunca o vê)
```

- O token JWT fica num **cookie HttpOnly** que dura até o `exp` do token (00:00). O `Authorization` enviado pelo navegador é ignorado.
- `mh3_ativa` é um cookie marcador (sem dados sensíveis) criado no login e removido no logout; é ele que permite distinguir "sessão vencida" de "nunca entrou".
- A checagem do `proxy.ts` é otimista (cookie presente e não vencido). **Quem autoriza é o back-end**: assinatura do JWT e permissões em cada chamada.

## Perfis

| Perfil | Menu |
|---|---|
| `SUPER_ADMIN` | apenas **Empresas** (cadastra empresas e cria o primeiro ADMIN de cada uma) |
| `ADMIN` | todos os módulos da empresa, **Usuários** e **Auditoria** |
| demais | só os módulos que o ADMIN concedeu (acessar / criar-editar / excluir) |

## Roteiro dos primeiros testes

1. Entre como **SUPER_ADMIN** (`ronaldo` e a senha inicial definida no back-end em `SUPER_ADMIN_PASSWORD`). Você cai em **Empresas**.
2. **Nova empresa** → marque "Criar o administrador agora" e informe nome, login e senha (8+ caracteres, letras e números).
3. **Sair** e entre com o login do administrador criado. Você cai no painel.
4. Em **Usuários**, crie um usuário e escolha o que ele pode fazer (matriz acessar / criar-editar / excluir). Entre com ele em outra janela anônima e confira que só vê o que foi liberado.
5. Teste os cadastros: Clientes, Parceiros, Frota, Contratos, Medições, Contas a pagar/receber.
6. Aprove uma **Medição**: a conta a receber aparece em ~1 s (gerada pelo financeiro via Kafka).
7. Esqueça a aba aberta até depois das 00:00 (ou apague o cookie `mh3_token` no navegador e recarregue): o site leva ao login com o aviso de sessão vencida.

## O que muda em relação à versão anterior

- Telas **Empresas** e **Usuários** foram refeitas para o novo modelo (empresa = cliente do sistema; usuários e permissões por módulo).
- "Empresa do grupo" (emitente) em Frota, Medições e Propostas agora é a própria empresa do usuário (`/api/empresas/emitentes`), e o campo se chama `empresa_emitente_id`. Escolher a empresa é opcional.
- O menu oculta o que ainda não tem back-end: apenas o *Fluxo de caixa*. *Relatórios*, *Gestão à vista* e *Contas a vencer* estão disponíveis (veja a seção Relatórios e painel).
- Ações que dependem de regras ainda não portadas no back-end (movimentação de estoque, ações de pneus, finalizar OS, faturar venda...) respondem erro ou só fazem o cadastro básico; a lista completa está no README do `Iloca-Back`.
- Toda exclusão pede a senha do usuário, conferida pelo gateway (5 erros bloqueiam novas tentativas por 15 minutos).
- Ids e valores chegam como número (antes, texto).

## Relatórios e painel

- **Relatórios:** cada tipo é gerado pelo serviço dono dos dados (`/api/relatorios-financeiro|operacao|cadastros`). Disponíveis: faturamento, lucro sobre parceiros, a pagar, a receber, pagar e receber, lucro, clientes, parceiros, estoque, pneus em estoque e movimentação de pneus. *Pendências* é montado no front com os dados da Gestão à vista (`/api/pendencias`). *Resultado por placa* ainda não existe.
- **Gestão à vista** (`/pendencias`): pendências manuais, documentos da frota, seguros, contratos a vencer, revisões vencidas, pneus e romaneios. Inclui as medições a gerar (contratos aprovados com ciclo fechado e sem medição; exige permissão em Medições). *Ajudas de motorista* ainda vem vazio.
- **Contas a vencer** (`/contas-vencidas`): contas a pagar e a receber vencidas ou a vencer em 10 dias.
- **Auditoria:** filtros (usuário, módulo, ação, período, texto) e paginação funcionando.
- **Contas a receber:** filtro por vencimento (mês ou período) além do status.

## Marca

- **Marca d'água na tela:** o logotipo "iloca" na diagonal, bem clarinho, em todas as telas do sistema (não aparece na apresentação nem no login). `components/ui/marca-dagua.tsx`.
- **Marca nos PDFs:** todo PDF sai com a marca d'água e a assinatura **"Powered by" + logotipo iloca** no rodapé (`lib/pdf/marca.ts`, aplicada em `entregarPdf`).
- Os arquivos da logo (SVG/PNG, fundo transparente) estão em `public/brand/`; `node scripts/gerar-logo.mjs` os gera de novo.
- **Preços na apresentação** (`components/landing/landing.tsx`, lista `PLANOS`): até 2 usuários R$ 300,00 · até 4 R$ 500,00 · até 10 R$ 1.000,00 · mais de 10 sob orçamento.

## Testes

Com o back-end completo no ar e o front em **produção** (`pnpm build && pnpm start`):

```bash
SUPER_ADMIN_PASSWORD=... node scripts/e2e-front.mjs   # 63 checks: bloqueio de páginas, sessão vencida, cookie até 00:00, empresas/usuários, preços e rotas novas
```
