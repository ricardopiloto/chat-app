# Review — Desenvolvedor Fullstack

**Change:** fix-recovery-key-reuse-after-redeem
**Data:** 2026-12-30
**Veredito geral:** Aprovado

Esta revisão foi feita **depois** da implementação (via Codex, prompt com o escopo de `tasks.md`), já com o diff real aplicado na working tree e `cargo test` rodado por mim fora do sandbox do Codex. Não é uma auditoria apenas do papel - é uma auditoria do código entregue contra o que `proposal.md`/`design.md`/`specs/` pediram.

## 1. Desenvolvimento do backend
Veredito: OK

- A mudança é implementável com o que já existe: `CredentialWrite` (`backend/src/api/auth/recovery.rs`) ganhou `revoke_recovery: bool`, e os três call sites (`recovery_key.rs::redeem_authorized` → `true`; `recovery.rs::change_password` → `false`; `recovery.rs::redeem_authorized` do código de operador → `false`) foram todos ajustados - confirmei lendo o `git diff`, não só o relatório do Codex.
- Como `CredentialWrite` não deriva `Default`, o compilador já obriga qualquer novo call site a declarar o campo - não há lacuna de "esqueceram de setar" possível sem erro de compilação. Isso bate com o que o `design.md` (Risks) já antecipava, só que de forma mais forte do que o texto do próprio `design.md` sugere (ver `review-architect.md`, dimensão 3).
- A `UPDATE` dentro de `finish_credential_change` ficou com dois ramos (`if write.revoke_recovery { ... } else { ... }`), e o ramo `false` é **byte-idêntico** à query anterior - exatamente o que o `design.md` exigia para não afetar `change_password`. Verifiquei isso lendo o diff linha a linha, não só confiando na descrição.
- Não há migração de banco nova: `recovery_vault`, `recovery_verifier_pubkey`, `recovery_generation` já existiam e já eram graváveis pelo caminho de troca de identidade.

## 2. Desenvolvimento do frontend
Veredito: N/A

Não há componente de frontend nesta change - `GET /api/auth/me` já expunha `has_recovery_key`; ele só passa a virar `false` mais cedo (depois de `key/redeem`, não só depois de reset com troca de identidade). Nenhum contrato de resposta mudou de forma, então nenhuma tela existente deveria quebrar. Não verifiquei o cliente Expo/frontend web porque a change e o `proposal.md` (Impacto) explicitamente dizem que não há mudança de superfície de API - só o *timing* de um booleano que o cliente já trata como `false` em outros fluxos (reset por código do operador).

## 3. Deploy e operação
Veredito: OK

- Nenhuma porta, serviço, variável de ambiente ou passo de deploy novo. É uma mudança de código dentro de uma rota já existente.
- Não há `.github/workflows` com `cargo test`/`clippy` para o backend neste repositório hoje (só existe `desktop-release.yml`, que não roda o backend) - ou seja, a verificação de "roda limpo" depende de alguém rodar localmente. Rodei eu mesmo: `cd backend && cargo test` → **262 passed, 0 failed** (incluindo os 9 testes de WebSocket que falharam no sandbox do Codex por `Operation not permitted` ao abrir socket local - confirmei que é limitação do sandbox, não regressão real, porque passam aqui fora dele).
- `cargo clippy --all-targets` não aponta nenhum warning novo nos arquivos tocados (`recovery.rs`, `recovery_key.rs`, `auth_recovery_key.rs`); os warnings existentes são todos em arquivos não tocados por esta change (`dice_toolbar.rs`, `typing.rs`, `voice_popout.rs`, etc.) e pré-existem a ela.
- Debug em produção: a mudança não adiciona nem remove nenhum log; o comportamento observável (`has_recovery_key` virando `false`) já é visível via `GET /api/auth/me`, igual ao caminho de reset por código de operador que já existia.

## 4. Qualidade de código
Veredito: OK

- `tasks.md` previu teste na parte crítica (autenticação/recuperação) e a implementação entregou: `redeemed_recovery_key_cannot_start_a_new_recovery` prova o bug corrigido (fiz o reviewer rodar a suíte e confirmar os 10 testes de `auth_recovery_key` verdes, incluindo este), e `ordinary_password_change_preserves_recovery_key` prova que `PUT /api/auth/password` não é afetado - exatamente os dois ângulos que `design.md` (Goals) pedia.
- O teste pré-existente `recovery_key_keeps_identity_and_envelopes` foi atualizado para refletir o novo comportamento (`has_recovery_key` agora `false` depois do redeem, nos dois pontos em que antes assumia `true`) - é a atualização certa, não uma flexibilização de asserção para "passar a qualquer custo": o comportamento mudou de propósito e a spec delta exige isso.
- Concorrência: o `design.md` já havia endereçado a corrida (fazer a invalidação na mesma transação `BEGIN IMMEDIATE` que já existe, não como query separada) - isso é o que o diff mostra. Os cenários de replay/concorrência de `challenge`/`ticket` que já existiam (`challenge_and_ticket_are_single_use_even_together`) continuam passando sem alteração.
- Organização: a mudança cabe inteiramente nos módulos já existentes (`recovery.rs`, `recovery_key.rs`), sem refactor não declarado.
- `CHANGELOG.md` recebeu entrada em `[Unreleased]`/`### Fixed`, no formato já usado pelo arquivo.

## 5. Execução das decisões arquiteturais
Veredito: OK

- A implementação segue `design.md` ao pé da letra: campo booleano (não o enum alternativo, que foi explicitamente rejeitado), limpeza de `recovery_vault`/`recovery_verifier_pubkey` + incremento de `recovery_generation` (não só incremento), tudo dentro da transação existente. Não houve reabertura de nenhuma decisão já tomada.
- Nenhuma limitação técnica nova apareceu na implementação que não estivesse prevista no design - a única coisa que "bateu numa limitação real" foi o sandbox do Codex não conseguir abrir socket para os testes de WebSocket, o que é uma limitação do ambiente de execução do Codex, não da arquitetura da change, e já está documentada como padrão conhecido deste projeto (sandbox não abre portas).

## Bloqueantes antes de implementar
- nenhum

## Limitações técnicas a reportar ao Arquiteto
- nenhuma
