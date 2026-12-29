# Review — Arquiteto de Soluções

**Change:** fix-message-pagination-scroll-back-skip
**Data:** 2026-12-29
**Veredito geral:** Aprovado

## 1. Definição da arquitetura técnica
Veredito: OK
- A implementação corresponde exatamente à Decision registrada em `design.md`: o branch `newest_page` foi removido de `list_since` (`backend/src/db/message.rs:174-205`); a query agora usa incondicionalmente `ORDER BY created_at DESC, id DESC LIMIT ?` e `messages.reverse()` roda sempre, antes do `enrich`. Não há mais duas formas de query para reconciliar — exatamente o "uma única forma de raciocinar, testar e acertar" que a Decision buscava.
- Stack, protocolo e parâmetros inalterados: mesma assinatura de `list_since` (`since`, `before`, `before_id`, `limit`), mesma rota, mesmo shape de resposta — confirmado por `git diff` e por `backend/src/api/messages.rs` (sem alteração).
- Escala: a mudança foi exercitada com um teste de 405 mensagens / 3 páginas de volta (200/200/5), que é o cenário mínimo necessário para provar a correção (o "older than cursor" ultrapassando o limite de página de 200). Suficiente para a carga que este endpoint historicamente atende.

## 2. Integração com a infraestrutura existente
Veredito: OK
- Nenhuma migração, nenhum índice novo necessário: `idx_message_channel_created ON message(channel_id, created_at)` (`0001_init.sql:79`) já cobre varreduras `ASC` e `DESC` igualmente bem. Nada na mudança exige índice composto com `id`, porque o filtro de empate (`AND id < before_id`) já era avaliado no `WHERE`, não na ordenação de índice.
- Nenhum serviço, porta, variável de ambiente nova. `.github/workflows/desktop-release.yml` continua sem etapa de teste — não é afetado e não precisa ser.

## 3. Qualidade de arquitetura e trade-offs
Veredito: OK
- Segurança/autorização: inalterado, filtro de `channel_id`/membership já existia e não foi tocado.
- Performance: a mudança é estritamente mais simples, não mais cara — mesma contagem de linhas lidas do banco (`LIMIT ?` em ambos os casos), apenas a direção do `ORDER BY` e um `reverse()` em memória sobre no máximo `limit` (200) elementos, trivial.
- Manutenibilidade: a Decision explicitamente escolheu colapsar o branch em vez de corrigi-lo mantendo os dois caminhos — isso elimina exatamente a costura (branch com dois braços que podiam divergir silenciosamente) onde o bug anterior viveu.
- Risco de regressão (Risks/Trade-offs do design.md): confirmado baixo **na prática**, não só em teoria — os testes menores (`no_cursor_returns_200_newest_messages`, `composite_cursor_walk_crosses_timestamp_tie_without_gaps`) passam inalterados, e a suíte completa do backend (260+ testes de contrato, mais integration/live_updates/scale) passa sem regressão, rodada diretamente fora do sandbox do Codex (que bloqueia bind de socket para os testes de WebSocket — falso-positivo já conhecido neste projeto, não uma regressão real).

## 4. Documentação e decisões (ADRs)
Veredito: Atenção
- `design.md` está bem registrado: Context, Goals/Non-Goals, uma Decision única com alternativa rejeitada e motivo, Risks/Trade-offs — segue o padrão já estabelecido pelas changes anteriores deste projeto. Nenhum diagrama necessário.
- O achado da revisão anterior (duplicação de requisito de spec) já foi corrigido: a delta agora usa `## MODIFIED Requirements` sobre os dois requisitos já existentes, em vez de criar um requisito irmão — confirmado lendo `specs/frontend-v2/text-messaging/spec.md` desta change.
- **Novo achado:** `proposal.md` (linha 29, seção Impact) afirma que `docs/contratos-e-fluxos.md` e `CHANGELOG.md` já descrevem o contrato pretendido corretamente e não precisam de edição. Isso é verdade quanto ao *conteúdo* final, mas a entrada do `CHANGELOG.md` da change anterior (`fix-message-pagination-newest-page`) já afirmava que a paginação para trás "no longer skips messages" — o que só se tornou verdadeiro agora, com esta change. Recomendação: adicionar uma entrada própria no `CHANGELOG.md` para esta change (mesmo que breve) deixando claro que a garantia de "sem lacunas" para canais grandes (>200 mensagens mais antigas que o cursor) foi fechada aqui, não na change anterior — e revisar a seção correspondente de `docs/contratos-e-fluxos.md` se ela atribuir a garantia completa à change anterior. Não bloqueia: o comportamento em produção já está correto, é rastreabilidade histórica.

## 5. Ponte entre produto e técnico
Veredito: OK
- O "Why"/"What Changes" do `proposal.md` traduz o relato do bug (projeto `chat-app-mobile`, canal de 401 mensagens, mensagem inalcançável) em uma correção técnica precisa — sem promessa vaga: a Decision é concreta o bastante para ter sido implementada e testada sem ambiguidade, e o resultado bate com o prometido.
- O delta de spec consolidado cobre exatamente os casos do design (dentro do limite, além do limite, página limítrofe, caminhada multi-página sem empates) e corresponde ao teste novo de 405 mensagens.

## Bloqueantes antes de implementar
- nenhum (implementação já concluída e verificada; esta revisão é pós-implementação)
