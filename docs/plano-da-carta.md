# Entrega 01 — Plano da Carta

## Carta sorteada

**C2 — Caixa de Vidro.** A carta pede que o comportamento interno da API fique visível e verificável. Para cumprir, o grupo precisa atender 3 critérios:

1. Operações críticas (criar, atualizar, excluir) geram log com nível INFO, WARN ou ERROR.
2. Existe uma suíte de testes cobrindo um Service, com casos de sucesso e de erro.
3. Os testes rodam por um comando único, sem intervenção manual (`npm test`).

## Como o grupo vai cumprir

| Critério | Solução | Quem |
| --- | --- | --- |
| 1. Logs | Biblioteca `pino`, com uma instância única em `src/config/logger.js`, injetada por construtor nos Services. INFO no sucesso, WARN quando uma regra de negócio é violada ou o recurso não existe, ERROR para falhas inesperadas (500). | Luiza |
| 2. Testes de Service | `OcorrenciaService` (regras R1 a R4, transições de status e 404) e `CategoriaService` (criação, nome duplicado e 404), com repository, mapper e logger simulados. | Bruno e Ester |
| 3. Comando único | Runner nativo `node:test` e o script `"test": "node --test"` no `package.json`. | Bruno |

## Entidades e rotas afetadas

A carta não cria entidades nem rotas novas. Ela atravessa as camadas existentes:

| Entidade | Service afetado | Rotas que passam a gerar log |
| --- | --- | --- |
| Ocorrência | `OcorrenciaService` | `POST /ocorrencias`, `PUT /ocorrencias/:id`, `DELETE /ocorrencias/:id`, `PATCH /ocorrencias/:id/status` |
| Categoria | `CategoriaService` | `POST /categorias`, `PUT /categorias/:id`, `DELETE /categorias/:id` |
| Equipe | `EquipeService` | `POST /equipes`, `PUT /equipes/:id`, `DELETE /equipes/:id` |

Também mudam `ApiExceptionHandler` (erros 500 vão para `logger.error`) e `server.js` (mensagens de inicialização pelo logger).

## Dependências novas

| Dependência | Tipo | Para quê |
| --- | --- | --- |
| `pino` | produção (`dependencies`) | Logs estruturados em JSON, com nível. |
| `node:test` e `node:assert` | nativos do Node.js 22 | Escrever e rodar os testes. Nada a instalar. |

## Maior risco

**Testes que dependem de infraestrutura.** Se os Services fossem testados com o banco e o logger reais, `npm test` exigiria PostgreSQL no ar e poluiria o terminal, o que quebraria o critério 3 (sem intervenção manual). A mitigação é a injeção por construtor: cada Service recebe repository, mapper e logger de fora, e os testes passam objetos simulados. Isso foi combinado entre Luiza e Bruno antes de começarem.

Riscos menores: os mocks podem divergir do comportamento real dos repositories (por isso os testes conferem só o contrato que o Service usa), e os logs não devem expor dados sensíveis (os registros guardam só `id`, `status` e campos de negócio).
