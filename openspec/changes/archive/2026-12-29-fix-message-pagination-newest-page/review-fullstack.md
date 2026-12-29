# Review — Desenvolvedor Fullstack

**Change:** fix-message-pagination-newest-page
**Data:** 2026-12-29
**Veredito geral:** Aprovado com ressalvas

## 1. Desenvolvimento do backend
Veredito: OK
- A API é implementável com o que já existe: `list_since` (`backend/src/db/message.rs`) já era um `sqlx::query_as` parametrizado com `format!`, e a mudança só adiciona um parâmetro e amplia a cláusula `WHERE`/`ORDER BY` com o mesmo padrão. Conferido no diff final — bate exatamente com o que `design.md` descreve.
- Autorização: `list_messages` continua chamando `membership_for_channel` → `history_visible_since` antes de montar a query; o novo `before_id` não abre nenhum caminho de leitura novo, só afeta o cursor dentro da janela já permitida.
- Modelagem/índice: a tabela `message` já tem `idx_message_channel_created ON message(channel_id, created_at)` (`backend/migrations/0001_init.sql`). Nenhuma migração nova é necessária — índice existente cobre o `ORDER BY ... DESC` e o filtro composto adicionados.
- `before_id` sem `before`: se um cliente mandar só `before_id` (sem `before`), o código cai no branch "página mais recente" (`newest_page = before.is_none()`) e ignora `before_id` silenciosamente, sem erro. Não é um bug — é um fallback seguro para uma combinação que o único chamador real nunca produz (`thread.ts` sempre manda os dois juntos ou nenhum) — mas vale uma linha de comentário no código ou no `design.md` registrando que essa combinação é intencionalmente ignorada, para quem ler o código depois sem o contexto desta revisão.

## 2. Desenvolvimento do frontend
Veredito: OK
- Viável com a stack real (SolidJS + Vite, `frontend/src/api/endpoints/conversation.ts` e `frontend/src/chat/thread.ts`), sem padrão novo introduzido.
- O diff troca a concatenação manual de query string por `URLSearchParams`, o que corrige de brinde um detalhe que a versão anterior tratava à mão (`encodeURIComponent` não escapava `+` da forma que os testes do backend precisaram contornar manualmente com `.replace('+', '%2B')`) — é uma simplificação, não uma regressão.
- Único outro chamador do endpoint (`frontend/src/chat/searching.ts`) nunca passa `before`, então não precisa de `before_id` — confirmado por grep em todo o repo; `design.md` já registra isso corretamente.
- Sem componente de UI novo, sem estado novo a gerenciar — `loadOlder` já guardava a mensagem mais antiga (`oldest`), só passou a ler mais um campo dela (`.id`, que `ChatMessage` já expõe). N/A para responsividade/usabilidade: não há UI nova.

## 3. Deploy e operação
Veredito: OK
- Sem variável de ambiente, porta ou serviço novo. Sem CI configurado para testes neste projeto (`.github/workflows/` só tem `desktop-release.yml`, que empacota instaladores) — a suíte local (`cargo test`, `npm run build`, `npm run lint`) já é o único gate real, e `tasks.md` usa exatamente esses comandos.
- Debug em produção: `before_id` é um parâmetro de query simples e visível em qualquer log de acesso HTTP; nenhuma observabilidade nova é necessária além do que o endpoint já tinha.

## 4. Qualidade de código
Veredito: OK
- Os testes cobrem exatamente os casos que o design exige: página mais recente com canal acima do limite (`no_cursor_returns_200_newest_messages`), e o caso de empate de timestamp atravessando a fronteira de página com e sem `before_id` (`composite_cursor_walk_crosses_timestamp_tie_without_gaps`) — esse segundo teste é particularmente bom: ele prova a lacuna legada (`before` sozinho continua vazio/incompleto) e a correção (`before`+`before_id` completa o histórico) no mesmo teste, em vez de só testar o caminho feliz.
- Seeding direto via `db::message::create` em teste de contrato já é padrão estabelecido neste projeto (`reactions.rs`, `camera_backgrounds.rs` fazem o mesmo) — não é um padrão novo sendo introduzido.
- `cargo clippy --all-targets` não aponta nenhum warning novo nos arquivos tocados (`message.rs`, `messages.rs`, `messages.rs` de teste); o único warning em `message.rs` (`too_many_arguments` em `create`) é pré-existente e não foi tocado por esta change.
- Tratamento de erro: `before_id` inválido (UUID malformado) já cai no comportamento padrão do extractor `Query` do Axum (400 automático), exatamente como `before` (timestamp malformado) já se comportava — nenhuma lacuna nova.
- `cargo test` completo: 263 passados, 0 falhas (rodado fora do sandbox do Codex, que bloqueava bind de socket local nos testes de WebSocket — não é falha real). `npm run build` e `npm run lint` do frontend, limpos (0 erros; 7 warnings pré-existentes fora dos arquivos tocados).

## 5. Execução das decisões arquiteturais
Veredito: Atenção
- A implementação segue `design.md` à risca — filtro composto, parâmetro opcional, branch único, sem redesenho não-anunciado.
- **Achado (converge com a revisão de Arquitetura):** `docs/contratos-e-fluxos.md:100` documenta o contrato deste endpoint e não foi atualizado para mencionar `before_id`; `CHANGELOG.md` não tem entrada para esta change, ao contrário de todo fix recente do projeto. Nenhuma tarefa em `tasks.md` cobre isso. Visto do ângulo de quem vai debugar isso depois: a documentação de contrato do projeto ficaria desatualizada em relação ao código assim que isso for considerado concluído.

## Bloqueantes antes de implementar
- nenhum

## Limitações técnicas a reportar ao Arquiteto
- nenhuma nova além da já registrada em `design.md` (lacuna legada de `chat-app-mobile`, que é tratada como follow-up fora deste repositório — concordo com esse escopo)
