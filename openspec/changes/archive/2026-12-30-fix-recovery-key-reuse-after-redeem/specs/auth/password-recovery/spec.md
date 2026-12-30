# Spec Delta

## MODIFIED Requirements

### Requirement: Recuperação com chave de recuperação preserva a identidade
O sistema SHALL permitir guardar por conta um segredo de recuperação opcional, composto por um `recovery_vault` (a chave secreta de identidade embrulhada com uma chave derivada do código de recuperação) e pelo verificador público de uma chave de assinatura derivada separadamente do mesmo código. O código SHALL ter pelo menos 128 bits de entropia, ser gerado no cliente e SHALL NOT ser enviado ao servidor. `POST /api/auth/recovery/key/challenge` SHALL devolver um desafio aleatório, curto e de uso único, sem revelar se o handle existe. `POST /api/auth/recovery/key/start` SHALL verificar uma assinatura do desafio vinculada a handle e operação, consumir o desafio e só então devolver o `recovery_vault` e um ticket de conclusão curto e de uso único. `POST /api/auth/recovery/key/redeem` SHALL exigir assinatura do ticket vinculada ao hash canónico da nova password e do novo cofre; SHALL consumir o ticket atomicamente com a troca de `password_hash` e cofre da **mesma** identidade, manter `identity_pubkey` e envelopes inalterados, revogar sessões e abrir sessão nova. Na mesma transacção, um resgate bem-sucedido SHALL invalidar a chave de recuperação usada: `recovery_vault` e `recovery_verifier_pubkey` SHALL ser removidos e `recovery_generation` SHALL ser incrementado, de modo que `has_recovery_key` passe a `false` e a mesma chave não autentique um novo `challenge`/`start`/`redeem`. Nenhuma prova reutilizável ou chave de assinatura privada SHALL atravessar a rede; desafio, ticket e assinaturas SHALL NOT constar de logs. O servidor SHALL recusar cofre com chave pública diferente da conta.

#### Scenario: Recuperação sem perda
- **WHEN** um utilizador com chave de recuperação a usa para repor a senha
- **THEN** o login com a nova password funciona, `identity_pubkey` e os envelopes de chave não mudam, e nenhuma participação passa a pendente

#### Scenario: Resgate bem-sucedido invalida a própria chave
- **WHEN** um resgate por chave de recuperação é concluído com sucesso
- **THEN** `GET /api/auth/me` passa a devolver `has_recovery_key: false` e uma nova chamada a `key/challenge` seguida de `key/start` para a mesma conta é recusada com 401, mesmo sem nenhuma troca de identidade entretanto

#### Scenario: Prova inválida não revela o cofre de recuperação
- **WHEN** `key/start` é chamado com uma assinatura inválida, ou para um handle sem chave de recuperação
- **THEN** a resposta é a mesma nos dois casos (401) e não contém o `recovery_vault`

#### Scenario: Cofre com outra identidade
- **WHEN** `key/redeem` traz um cofre cuja chave pública difere da guardada na conta
- **THEN** o pedido é recusado com 400 e a conta não muda

#### Scenario: O código nunca chega ao servidor
- **WHEN** a chave de recuperação é criada ou usada
- **THEN** nenhum pedido de rede contém o código em claro nem a chave secreta de identidade

#### Scenario: Replay e resgates concorrentes
- **WHEN** o mesmo desafio ou ticket é usado duas vezes, inclusive em pedidos simultâneos
- **THEN** no máximo um uso tem sucesso; o outro recebe resposta uniforme de autorização e não modifica credenciais, cofre ou sessões

#### Scenario: Assinatura vinculada ao pedido
- **WHEN** um ticket ou assinatura obtido para outra operação, handle, password ou cofre é reutilizado
- **THEN** o resgate é recusado sem modificar a conta

#### Scenario: Alterar a senha pela rota normal não invalida a chave de recuperação
- **WHEN** um utilizador autenticado altera a senha por `PUT /api/auth/password` (sem passar pelo resgate por chave de recuperação)
- **THEN** `has_recovery_key` e o `recovery_vault`/`recovery_verifier_pubkey` existentes mantêm-se inalterados
