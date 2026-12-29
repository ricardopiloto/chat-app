# Review — Arquiteto de Soluções

**Change:** fix-message-pagination-newest-page
**Data:** 2026-12-29
**Veredito geral:** Aprovado com ressalvas

## 1. Definição da arquitetura técnica
Veredito: OK
- A change permanece inteiramente dentro da stack já estabelecida (README.md: Rust/Axum + SQLite no backend, SolidJS no cliente) — nenhuma linguagem, framework, protocolo ou dependência nova. `proposal.md` e `design.md` são explícitos sobre isso.
- Responsabilidades claras e no lugar certo: a lógica de cursor fica inteira em `list_since` (camada de acesso a dados), o handler HTTP (`list_messages`/`MessageQuery`) só repassa o novo campo, e o cliente web só adiciona o parâmetro na chamada existente — nenhuma camada ganhou responsabilidade nova além do que o fix exige.
- Escalabilidade não é quantificada explicitamente (volume de mensagens, concorrência de escrita), mas isso é adequado ao tamanho da mudança: é uma correção de contrato num endpoint já existente, não uma nova capacidade com SLA próprio. Não vejo motivo para exigir isso aqui.

## 2. Integração com a infraestrutura existente
Veredito: OK
- Nenhum serviço, porta, processo ou rota nova. A mudança corre dentro do mesmo binário Axum e do mesmo bundle do cliente web, exatamente como o resto do endpoint já funciona — nenhum impacto em `docs/deploy-producao.md` ou no proxy reverso.
- Sem mudança de schema, sem migração, sem estratégia de dados nova — confirmado lendo `backend/migrations/` e o diff final: só lógica de query.

## 3. Qualidade de arquitetura e trade-offs
Veredito: OK
- Segurança: a checagem de autorização (`membership_for_channel` → `history_visible_since`) no handler é anterior à mudança e não foi tocada; o novo parâmetro não abre nenhum caminho de leitura fora do que a membresia já permite. Confirmado lendo `backend/src/api/messages.rs`.
- Performance: a tabela `message` já tem `idx_message_channel_created ON message(channel_id, created_at)` (`backend/migrations/0001_init.sql`). Esse índice cobre igualmente bem o novo scan `DESC` (página mais recente) e o filtro composto `created_at = before AND id < before_id` (o desempate por `id` só se aplica dentro do pequeno grupo de linhas com o mesmo timestamp, que o índice já isola) — não há necessidade de índice novo. **Observação (não bloqueante):** `design.md` não discute isso; vale uma frase confirmando que o índice existente já serve as duas direções e o filtro composto, para não deixar essa checagem implícita para quem ler o ADR depois.
- Manutenibilidade: a branch única (`if newest_page`) e os dois parâmetros simples (`before`, `before_id`) em vez de um cursor opaco são a escolha certa para o tamanho real deste projeto — `design.md` já registra essa alternativa e por que foi rejeitada.

## 4. Documentação e decisões (ADRs)
Veredito: Atenção
- `design.md` em si está acima da média: Contexto, Goals/Non-Goals, Decisões com alternativas rejeitadas e motivo, Riscos, Plano de migração — segue bem o padrão de ADR que o projeto já usa em outras changes.
- **Achado:** o contrato REST documentado em `docs/contratos-e-fluxos.md:100` (*"`GET /api/channels/{id}/messages?before=` ... Página mais recente primeiro. `before` pagina para trás."*) é a documentação de contrato que este próprio projeto mantém e cita no README sob "Integration". Essa mudança adiciona um parâmetro novo (`before_id`) ao mesmo endpoint e não atualiza essa linha. Quem só ler `docs/contratos-e-fluxos.md` não vai saber que `before_id` existe.
  - Recomendação: adicionar uma tarefa a `tasks.md` para atualizar essa linha antes de considerar a change concluída.
- **Achado:** todo fix recente listado em `CHANGELOG.md` carrega uma entrada citando o id da change entre parênteses (ex.: `fix-account-settings-call-controls-overlap`, `fix-participant-volume-slider`). Esta change não tem entrada em `[Unreleased]` e `tasks.md` não tem tarefa para isso — é uma convenção consistente do projeto, não uma opção.
- Diagrama: não necessário — a complexidade (um parâmetro opcional, uma condição composta) não justifica um mermaid, e nenhuma change de porte parecido no projeto usa diagrama para isso.

## 5. Ponte entre produto e técnico
Veredito: OK
- O "Why" do `proposal.md` (bug real, achado ao investigar uma tarefa de outro projeto) chega a `design.md` com decisões técnicas concretas e rastreáveis, e dali a requisitos SHALL com cenários testáveis na spec delta — a cadeia proposal → design → spec → tasks está coerente.
- O crescimento de escopo (de "trocar ORDER BY" para "cursor composto") está documentado com honestidade no próprio `proposal.md` ("Why this grew from the original plan"), citando a descoberta concreta que forçou a decisão — isso é exatamente o tipo de registro que evita a mesma pergunta se repetir numa revisão futura.
- A fronteira com `chat-app-mobile` (repositório separado) está bem desenhada: a change não tenta alterar código fora deste repositório, mas documenta explicitamente, tanto em `proposal.md` quanto em `design.md`, o que aquele projeto ainda precisa adotar por conta própria e por quê.

## Bloqueantes antes de implementar
- nenhum
