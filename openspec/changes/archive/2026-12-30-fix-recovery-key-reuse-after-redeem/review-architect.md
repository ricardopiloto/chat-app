# Review — Arquiteto de Soluções

**Change:** fix-recovery-key-reuse-after-redeem
**Data:** 2026-12-30
**Veredito geral:** Aprovado

## 1. Definição da arquitetura técnica
Veredito: N/A

Não há stack nova, componente novo nem mudança de carga/escala envolvida. A change altera uma única instrução SQL dentro de uma transação já existente (`finish_credential_change`, `backend/src/api/auth/recovery.rs`) e adiciona um campo booleano a uma struct já existente (`CredentialWrite`). Nenhuma rota, protocolo ou dependência nova é introduzida — `proposal.md` (Impacto) confirma "No API surface or request/response shape changes" e isso bate com o diff real (`backend/src/api/auth/recovery.rs`, `recovery_key.rs`).

## 2. Integração com a infraestrutura existente
Veredito: OK

- As colunas `recovery_vault`, `recovery_verifier_pubkey` e `recovery_generation` já existem desde a migração original de `password-recovery` (`openspec/changes/archive/2026-10-08-password-recovery/design.md:118`) e já são escritas pelo caminho de troca de identidade (`apply_identity_replacement` em `backend/src/api/auth/mod.rs`). A change reaproveita exatamente essas colunas, sem schema novo — `design.md` (Migration Plan) está correto ao dizer que não há migração.
- O padrão de transação (`BEGIN IMMEDIATE` em SQLite via `sqlx`) é o mesmo já usado em todo `recovery.rs`/`recovery_key.rs`; a change não introduz um padrão de acesso a dados novo, só estende uma `UPDATE` já existente dentro da mesma transação — coerente com a decisão nº3 do parecer original ("Mudança de identidade é transacional", `docs/parecer-recuperacao-senha.md:21`), que pedia precisamente reaproveitar uma primitiva transacional para os resets.
- Observação à parte (não bloqueante, pré-existente e não alterada por esta change): `docs/arquitetura-tecnica.md:66` declara uma "repository layer" como a decisão que permitiria trocar SQLite↔Postgres sem tocar a camada de domínio, mas o módulo de auth usa `sqlx::query` bruto, específico de SQLite (`BEGIN IMMEDIATE`), diretamente nos handlers. Isso já era assim antes desta change e esta change não aprofunda o desvio — só estende uma query já existente no mesmo arquivo e estilo. Não é um bloqueante desta mudança, mas fica registrado como divergência arquitetural pré-existente caso o projeto migre para Postgres no futuro.

## 3. Qualidade de arquitetura e trade-offs
Veredito: OK

- **Segurança:** esta é, em essência, uma correção de segurança — fecha a janela em que a mesma chave de recuperação permanecia válida indefinidamente após uso, que `docs/parecer-recuperacao-senha.md:24` (item 6, "Invalidar credenciais de recuperação antigas") já havia identificado como requisito, mas apenas para o caminho de troca de identidade (Reset A / `PUT /auth/identity`); o parecer original não cobriu a auto-invalidação do próprio redeem por chave (Reset B/7.4), que é exatamente o gap fechado aqui. A change está alinhada com o princípio já estabelecido no projeto, só fecha uma lacuna que o parecer original deixou passar no caminho irmão.
- **Performance:** nenhum impacto. A `UPDATE` ganha três colunas adicionais na mesma linha já sendo escrita; não há nova consulta, índice ou N+1.
- **Manutenibilidade:** a decisão de usar um campo booleano `revoke_recovery` (em vez do enum de três estados considerado em `design.md`) é defensável e, na prática, mais segura do que o próprio `design.md` reconhece: como `CredentialWrite` não deriva `Default`, o compilador Rust já obriga todo call site (presente e futuro) a declarar o campo explicitamente — o risco listado em `design.md` ("[Risk] A future call site reuses `new_pubkey: None` without setting `revoke_recovery`") é mitigado por construção da linguagem, não só por disciplina de revisão como o texto sugere. Vale ajustar essa frase do `design.md` para refletir isso, mas não é bloqueante.

## 4. Documentação e decisões (ADRs)
Veredito: OK

`design.md` segue o padrão já usado neste projeto para suas próprias decisões técnicas (contexto → decisões com alternativa rejeitada e motivo → riscos → plano de migração), no mesmo espírito do parecer técnico de `docs/parecer-recuperacao-senha.md`. As duas decisões centrais (campo booleano vs. enum; limpar vault+verifier vs. só incrementar geração) têm alternativa explicitamente considerada e motivo de rejeição. Não há componente ou fluxo de dados novo que justifique diagrama.

## 5. Ponte entre produto e técnico
Veredito: OK

O "Why" do `proposal.md` é o mesmo problema already framed no parecer técnico do projeto (chave de recuperação deve se comportar como credencial de uso único, não como chave mestra permanente) — não é um requisito novo inventado para esta change, é a conclusão lógica de uma decisão de produto/segurança que o próprio projeto já tinha tomado parcialmente (item 6 do parecer, implementado só para o caminho de troca de identidade). O `specs/auth/password-recovery/spec.md` (delta) traduz isso em requisito testável e sustentável na arquitetura existente (mesma transação, mesmas colunas, sem efeito colateral em `PUT /api/auth/password`), o que já foi confirmado pela implementação real (`git diff`) e pelos testes de contrato.

## Bloqueantes antes de implementar
- nenhum (a implementação já foi feita e os testes de contrato relevantes, incluindo a suíte completa do backend, passam — 262/262)
