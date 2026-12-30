# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

Product versions align with `frontend/package.json` and `backend/Cargo.toml` unless noted. Up to 0.8.1 `frontend/` was the v1 client; since 1.0.0 it holds the v2 client (the rewrite formerly developed as `frontend-v2/`).

## [Unreleased]

### Fixed

- Redeeming a recovery key now invalidates the key used, preventing indefinite reuse of the same key (`fix-recovery-key-reuse-after-redeem`).

## [1.16.0] - 2026-12-29

### Added

- Linux screen sharing can capture system audio through a native PipeWire addon and publish it alongside the selected screen or window video; when the addon or PipeWire session is unavailable, sharing continues with video only (`add-linux-screen-share-native-audio-capture`).

### Fixed

- Channel message history now opens on the newest 200 messages, and backward pagination with `before` and `before_id` no longer skips messages that share a timestamp (`fix-message-pagination-newest-page`).
- Backward channel message pagination with `before` and `before_id` now remains gap-free for channels of any size, including when more than 200 messages lie between pages (`fix-message-pagination-scroll-back-skip`).

## [1.15.3] - 2026-11-20

### Fixed

- Account settings (My Account, Audio and Video, etc.) no longer show a squeezed or duplicated call-control row in the collapsed navigation rail during a call; the floating call player remains available while away from the call's channel (`fix-account-settings-call-controls-overlap`).

## [1.15.2] - 2026-11-20

### Changed

- Desktop release installers now include the operating system in their filenames: `parley-chat-app-linux-<version>-<arch>.AppImage`, `Parley-windows-<version>.exe`, and `Parley-macos-<version>.dmg`. Updated the installation scripts to select the new Linux and Windows names.

## [1.15.1] - 2026-11-18

### Fixed

- Corrected the per-participant volume application result: selecting a participant with no matching remote audio element now reports failure instead of silently succeeding. A diagnostic warning includes the searched identity and identities on the current audio elements, and focused automated coverage checks both matching and missing elements (`fix-participant-volume-slider`).
- Removed the oversized native tooltip from the participant volume slider while retaining its accessible label (`fix-participant-volume-slider`).

### Documentation

- Added OpenSpec plans for Linux screen-share system audio and native capture, and for investigating a composition editor freeze. These are planned work, not implemented features.

## [1.15.0] - 2026-11-17

### Added

- Screen sharing now offers an option to include computer/system audio (Windows loopback; Wayland via portal where supported, otherwise falling back to video-only), and the desktop popout gains a screen-share control that relays to the owning call (`add-screen-share-audio-and-popout-controls`).
- Deafened state is now persisted per voice occupant and shown as a headset icon beside the mic/camera status on every call tile, including for listeners (`fix-call-controls-regressions-and-cleanup`).

### Changed

- Call tile chips and caption (name, handle, mic/camera/deafened state, volume slider) are hidden by default and reveal on hover, keyboard focus, or a tap on touch devices (`fix-call-controls-regressions-and-cleanup`).
- LiveKit connection quality is now shown for every call participant, not only the local user, in the existing top-right tile position (`fix-call-controls-regressions-and-cleanup`).

### Fixed

- Per-participant remote volume (0–200%) now reliably applies and survives reconnects and track replacement; the shared Web Audio context resumes on user interaction instead of silently staying suspended (`fix-call-controls-regressions-and-cleanup`).
- Removed the redundant "Speaking" text chip from call tiles; the speaking ring, bench highlight, and sidebar tooltip still indicate who is talking (`fix-call-controls-regressions-and-cleanup`).
- Removed the "Decrypted on this device" overlay from chat attachment thumbnails; the encrypted caption, zoom, and download controls are unaffected (`fix-call-controls-regressions-and-cleanup`).
- Aligned the "On the bench" icon and label in the call composition footer (`fix-call-controls-regressions-and-cleanup`).

## [1.14.0] - 2026-11-16

### Changed

- Camera blur and virtual backgrounds use the landscape MediaPipe selfie segmenter, served by the app from `/mediapipe/selfie_segmenter_landscape.tflite` (`camera-blur-segmentation-model`).

## [1.13.1] - 2026-11-14

### Changed

- Call connection-quality hover shows the current state (Excellent / Good / Poor / Lost / Unknown) instead of a generic disclaimer.

## [1.13.0] - 2026-11-14

### Added

- Per-participant local call volume (0–200%, persisted by account handle), with Web Audio boost above 100% (`per-participant-volume-boost`).
- Desktop close-button preference (hide to tray vs quit), with a first-close native prompt and a Settings control on the install (`close-button-behavior-preference`).
- Desktop call popout: hover/focus-revealed mic, camera, deafen, and Hang Up controls that relay to the owning main window (viewer room stays receive-only) (`add-popout-call-controls`).
- Local LiveKit connection-quality chip on the primary call tile (Excellent / Good / Poor / Lost / Unknown), with accessible label and honest tooltip — not ping or jitter (`add-connection-quality-indicator`).

### Changed

- LiveKit active-speaker cadence: `audio.update_interval: 200` ms and `smooth_intervals: 2` in `infra/livekit.yaml` so speaking indicators follow speech sooner without a frontend polling path (`tune-speaking-indicator-latency`).

### Fixed

- Mobile web: switching apps no longer hangs up an active call; returning to the same document reconnects or recovers media when possible, while abandoned seats still expire via occupancy heartbeat (`keep-mobile-call-connected-in-background`).
- Call join sound now plays after a remote LiveKit participant appears in the call grid (including listen-only avatars), not on HTTP occupancy reservation; popout viewers stay silent and reconnects do not duplicate (`sync-join-sound-with-participant-arrival`).
- Desktop/web call session: leave and join no longer wait forever on a stalled LiveKit disconnect; pagehide clears idle call UI immediately; Electron main window disables background throttling and enforces a single app instance so a tray relaunch restores the existing window instead of starting a second call session (`fix-stale-background-call-blocks-rejoin`).

## [1.12.0] - 2026-11-13

### Added

- Public terms and privacy pages in English and Brazilian Portuguese, with official and self-hosted text variants, build-time operator identity, and links from registration and public homes (`terms-and-privacy-documents`).

### Changed

- **BREAKING (desktop):** releases no longer publish Linux `.deb`/`.rpm` or Windows MSI. Official installers are AppImage, NSIS `.exe`, and macOS DMG only (`desktop-self-update-only-installers`). Migrate legacy package installs to AppImage or NSIS for automatic updates.

## [1.11.1] - 2026-11-13

### Fixed

- Marketing home: TypeScript build failed on `key[0]` possibly undefined when building nav link labels; use `charAt(0)` instead.

## [1.11.0] - 2026-11-13

### Added

- Marketing home for the official Parley instance, with Portuguese and English content, desktop release links, SEO metadata, and build generated sitemap and robots files. Other instances retain their existing public home.

## [1.10.1] - 2026-11-11

### Fixed

- Desktop client (Electron): call popout now uses the same custom title bar as the main window, with window controls acting on the window that invoked them.
- Call grid: participant captions now fade in on tile hover or keyboard focus; speaking, muted, local-user, and screen-share status chips remain visible.

## [1.10.0] - 2026-11-11

### Added

- Desktop client (Electron): 1px window edge on the custom title-bar chrome so the restored frameless window stays visible on dark OS themes; border clears while maximized (`electron-window-border`).
- Dice channel: an appearance editor in the toolbar lets each account choose and save dice colour, material, texture, and sound per channel; rolls include the saved `appearance` snapshot. (The live 3D overlay does not yet apply that appearance to animated rolls.) (`dice-appearance-preferences`).
- Custom camera backgrounds: upload, select, and remove personal backgrounds in Audio & Video settings alongside the existing blur levels. (`custom-camera-backgrounds`).

### Changed

- Call controls: 40×40px buttons now show hover, pressed, and keyboard focus states, respect `prefers-reduced-motion`, and place a visual divider between the camera and blur settings buttons in the user panel and floating mini-player (`call-controls-visual-feedback`).

## [1.9.1] - 2026-11-10

### Fixed

- Desktop Linux AppImage: system tray icon was invisible because tray PNGs were not packaged; icons are now included (and unpacked from asar) with a path fallback for `app.asar.unpacked`.

## [1.9.0] - 2026-11-10

### Added

- Dice channel (`ChannelType::Dice`) under VTT tools, `NdM+K` rolls with server-side RNG, `dice_roll` cards, 3D overlay (`@3d-dice/dice-box-threejs`), and a `dice_animations_enabled` toggle on Text channels (`chat-dice-rolling`).
- Dice toolbar in the Dice channel footer: per-account face checklist (`GET`/`PUT /api/auth/dice-toolbar`), left-click selects/increments, right-click decrements (`dice-channel-toolbar`).
- Desktop client (Electron): system tray icon with **Open** / **Quit**, and native OS notifications for mentions/replies and channel news when the main window is unfocused (`electron-system-tray-notifications`).

### Changed

- **BREAKING (desktop):** closing the main window (X / `mesa:close`) hides the app to the tray instead of quitting; permanent exit is only via **Quit** on the tray (`electron-system-tray-notifications`).

## [1.8.0] - 2026-11-09

### Added

- Chamada de voz: ao reconectar com a rota já a apontar para um canal de voz (recarregar a página, aba restaurada pelo browser, ou link directo), aparece um modal pedindo confirmação explícita antes de ligar — nunca reconecta automaticamente sem essa confirmação. Recusar leva ao primeiro canal de texto do servidor, ou à vista do servidor se não houver nenhum. Navegar para o canal normalmente, dentro da sessão já aberta (ex. clicar na sidebar), continua a entrar direito, sem o modal.
- Destaque (spotlight) da Grade: botão de tela cheia real do navegador no tile principal da partilha destacada, com estado sincronizado mesmo quando a saída não passa pelo botão (tecla Esc, gesto do sistema).
- Botão de download do cliente desktop na página pública, apontando para a página de releases mais recente no GitHub.

### Changed

- Painel de Membros começa colapsado por omissão, mesmo em viewport largo (antes abria automaticamente); a preferência continua lembrada durante a sessão depois da primeira escolha explícita.
- **BREAKING (fidelidade visual):** com destaque activo na vista de Grade, as câmaras e partilhas secundárias passam da coluna lateral direita para uma faixa inferior, em qualquer largura de janela — diverge deliberadamente do mockup original de fidelidade visual, por pedido directo do utilizador.

## [1.7.0] - 2026-11-08

### Added

- Pré-visualização de links: URLs do YouTube, Vimeo, Spotify, SoundCloud e TikTok são resolvidas pelo oEmbed oficial de cada provedor e aparecem como miniatura com selo do provedor e botão de play — o player de terceiros só carrega ao clique explícito, nunca automaticamente. Um link directo para um arquivo de vídeo (`.mp4`, `.webm`, etc.) toca inline com um player nativo, sem precisar de clique.

### Changed

- A política de segurança de conteúdo (CSP) passa a permitir `frame-src` para os cinco hosts de embed acima (`www.youtube-nocookie.com`, `player.vimeo.com`, `open.spotify.com`, `w.soundcloud.com`, `www.tiktok.com`), além do já existente `challenges.cloudflare.com`.

### Fixed

- Painel de gestão de webhook de canal: a URL de publicação e o token mostrados uma vez passam a aparecer numa faixa alinhada com o botão de copiar (antes ficavam sobrepostos); os campos de nome e o seletor de avatar passam a usar o estilo padrão da aplicação. O painel agora mostra a imagem real do avatar configurado, em vez de só o texto "tem avatar"/"sem avatar".

## [1.6.0] - 2026-11-08

### Added

- Webhooks de canal: uma conta de integração dedicada por canal de texto (nome e avatar próprios), criada e gerida por quem administra o canal, com URL secreta mostrada uma única vez. Aceita publicação externa (`POST /api/webhooks/{id}/{token}`) com limite de tamanho e de taxa por webhook e origem; revogar desactiva o link sem apagar a conta nem o histórico, e reactivar reaproveita a mesma identidade. Mensagens da integração guardam um retrato do nome e avatar no momento do envio (alterações posteriores não reescrevem o histórico) e levam um selo visível, nunca aparecendo como pessoa. Como o conteúdo chega em claro ao servidor mesmo em canais com E2EE, activar um webhook exige confirmação explícita do gestor e o canal mostra um aviso a todos os leitores.
- Desktop self-update checks once on launch. Windows NSIS and writable Linux AppImages download a published update and offer a restart or installation on exit; macOS, MSI, deb, rpm, and non-writable AppImages show a manual release link. The release workflow attaches `latest.yml`, `latest-linux.yml`, and separate `*.blockmap` files for Windows installers (and macOS if produced) to a draft release tagged `vX.Y.Z`; the AppImage embeds its blockmap. Installers remain unsigned and macOS is not notarized. Users on 1.5.0 must install the first updater release manually once.
- Supressão de ruído explícita também no teste de microfone das definições (`getUserMedia`), alinhado com o que a chamada real já pedia por omissão ao LiveKit; um algoritmo de supressão mais avançado fica registado no backlog para o futuro.

### Changed

- **BREAKING (comportamento):** abrir um canal de voz entra directamente na chamada, sem tela de pré-entrada. Quem pode falar entra com o microfone ligado por omissão (respeitando a preferência salva de microfone desligado) e a câmara sempre desligada, podendo ligá-la depois; quem só pode ouvir entra em modo de escuta. Uma falha ao entrar mostra erro com nova tentativa manual e acesso a Áudio & Vídeo, sem repetição automática. O teste de vídeo com faixa sintética («Testar vídeo») deixa de estar acessível nesta tela; o teste local de câmara continua nas definições.
- **BREAKING (requisito, não de API pública):** a janela principal do Electron passa a ter uma barra de título própria, no estilo VSCode/Discord, em vez da decoração nativa do sistema — reverte a decisão anterior de o shell desktop ser só um wrapper fino sem chrome acrescentado. `titleBarOverlay` no Windows preserva snap/Aero nativos; o macOS mantém os "semáforos" nativos só reposicionados; o Linux desenha controlos próprios. O diálogo de partilha de tela e a janela de popout de chamada continuam com decoração nativa.
- A janela flutuante (PiP) da chamada adapta tamanho e posição ao espaço disponível em janelas menores, preservando arrastar, encaixar nos cantos e os controlos.
- Partilha de tela pode começar tanto em Composição como em Grade (antes só em Grade); a vista muda automaticamente para Grade quando a partilha é iniciada com sucesso, e quem está a partilhar fica claramente identificado na Grade.
- Edição da cena activa passa a ser exclusiva de quem criou o canal; o dono do servidor deixa de ter esse privilégio automático.
- Mudança de cargo ou de ACL de um canal durante uma chamada actualiza o acesso efectivo de quem já está ligado em tempo real, incluindo a retirada imediata da permissão de falar quando revogada, e remover um membro do servidor encerra a chamada dessa pessoa imediatamente nos outros clientes — sem precisar de recarregar. (A reconciliação completa da lista de presença após uma reconexão com eventos perdidos durante o corte continua em investigação.)
- Diagnóstico mais detalhado (sem expor segredos) para a falha de primeira abertura do popout de chamada no Windows; a correcção definitiva da sequência de preparação ainda depende de reprodução confirmada no Windows.

## [1.5.0] - 2026-11-04

### Added

- Página pública do Parley no navegador, servida em `/` para quem não tem sessão: cabeçalho com «Entrar», hero com um print real do aplicativo (dados de demonstração), princípios, três recursos, faixa de privacidade, passos para começar com o mascote, perguntas frequentes e rodapé, em pt-BR e en. «Hospedar» abre o guia `docs/deploy-producao.md` em nova aba; «Entrar» leva a `/login`. A página tem um único `h1`, link de salto, navegação rotulada, perguntas frequentes operáveis por teclado, respeita `prefers-reduced-motion`, não faz pedidos autenticados e define `noindex` só em `/`. Um visitante de instância ainda vazia vai direto ao cadastro da primeira conta (a página aparece de imediato e a consulta de estado roda em segundo plano, com limite de 3 s; falha, `429` ou tempo esgotado contam como instância já configurada).
- Tela inicial do desktop (Electron) com mascote, painel «Instância selecionada», «Entrar», «Criar uma conta» e «Conheça o Parley», que abre no navegador do sistema. O aplicativo não tem página de marketing: a primeira tela é esta. O endereço da instância passa a ser pedido num diálogo (abre sozinho no primeiro início), com a mesma validação de `GET /health`; «Trocar de instância» volta a esta tela.
- Desbloqueio como «conta salva»: cartão com título de retorno, avatar, nome e `@handle` com a etiqueta «Neste dispositivo», painel da instância somente leitura no desktop com «Usar outra conta ou instância», campo da senha do cofre com «Mostrar/Ocultar» (`aria-pressed`) e o texto «Não consigo desbloquear». «Recuperar identidade» continua sempre visível, com o aviso e a confirmação de antes.
- Escolha da tela de entrada como função pura (`frontend/src/auth/entryScreen.ts`) com tabela de precedência testável, sinal `nativeEntry` para o desktop (`home`, `login`, `register`) e módulo `instanceStatus.ts` que compartilha uma consulta de `GET /api/instance/status` por visita.
- `npm run verify:entry-screens` (tabela de casos da escolha de tela, paridade pt/en, ausência de cores literais, arquivos do sistema de design intactos) e `npm run verify:instance-status` (uma consulta por visita, tempo limite, `429`, expiração e invalidação depois de criada a primeira conta). `frontend/scripts/measure-controls.mjs` mede as alturas dos controles no navegador (`playwright-core` via `npx`, sem dependência no projeto).
- Documentação: relatório de fidelidade em `docs/design-ref/parley-entry-fidelity.md` com capturas por estado, tema e largura e comparações lado a lado com os protótipos (`docs/design-ref/parley-entry-captures/`), e a tela inicial do desktop descrita em `docs/desktop-release.md`.

### Changed

- Login e cadastro viram um **cartão único** com o controle «Entrar»/«Criar conta», visível em todos os estados (inclusive o pedido de verificação por e-mail e o formulário com e-mail verificado), exceto na primeira conta. O conteúdo de «Criar conta» continua guiado pelo modo de registro da instância: `aberto` pede o e-mail, `fechado` pede o convite, a primeira conta mostra o cadastro inicial e `?invite=` abre o formulário com convite. O cadastro com e-mail permanece igual na web e no aplicativo. Campos, ordem das etapas, mensagens e contratos de API não mudam, e o login continua pedindo handle e senha.
- «Voltar ao início» e «Trocar de instância» passam a ser botões do sistema de design. Depois de «Trocar de conta», a web vai ao login (antes caía na página pública) e o desktop vai à tela inicial.
- Controles das telas de entrada com uma só altura (50 px, diferença de até 1 px medida no navegador): `entry-control` em `frontend/src/entry.css`. Os alternadores de tema e de idioma ficam iguais (pílula de 36 px, mesma borda e mesmo estado ativo).
- O mascote nas telas é a versão com fundo transparente (`frontend/src/assets/parley-mascot.webp`, a partir de `parley-mascote-acenando-transparente.png`); o README da pasta do mascote documenta as versões transparentes.
- Catálogos pt-BR e en ganham as chaves da página pública, da tela inicial do desktop e do desbloqueio.
- Sem mudança de backend, banco, contratos de API, `tokens.css`, `tailwind.config.ts`, `components/ui.css` nem `components/ui/*`.

## [1.4.0] - 2026-11-04

### Added

- Lembretes opcionais da chave de recuperação (`KEY_REMINDERS=true`): boas-vindas após cadastro com e-mail verificado e, para contas ainda sem chave, até três lembretes ao criar canais, com intervalo mínimo de 24 horas. A preferência por conta está em `PATCH /api/auth/key-reminders` e nas configurações da conta. Os e-mails apontam só para `PUBLIC_BASE_URL/account#recovery` e nunca carregam chaves, códigos, segredos ou tokens.
- Recuperação iniciada por e-mail verificado (`RESET_EMAIL=true`, desligado por padrão): pedido `POST /api/auth/recovery/email/request` com resposta 202 uniforme, limites por IP e e-mail e link `/recover#handle=…` apenas para contas com chave. Sem chave, a mensagem orienta a procurar o operador. O e-mail não autoriza reset; os fluxos por chave e código do operador enviam aviso depois da reposição.
- Cadastro por e-mail confirmado antes de criar a conta (`email-registration`). A pessoa informa só o e-mail e aceita os termos (`POST /api/auth/email/request`, resposta `202` sempre genérica); recebe um link `…/register#email_token=…` válido por 5 horas e de uso único, com o token no fragmento do URL (nunca em caminho ou query) e guardado só como hash. A página valida o token por `POST /api/auth/email/verify` e o cadastro atual (`POST /api/auth/register`) aceita o campo opcional `email_token`, que cria a conta com o e-mail verificado, sem pertencer a nenhum servidor.
- Modo de registo `REGISTO_MODO=fechado|aberto` (padrão `fechado`, que mantém o convite obrigatório e o comportamento anterior). `GET /api/auth/register/config` informa o modo e a chave pública do Turnstile. Em `aberto`, um e-mail verificado dispensa o convite; um convite válido continua a levar a conta para o servidor.
- Envio de e-mail por Resend (`EMAIL_API_KEY`, `EMAIL_FROM`) ou, sem chave, por um remetente de log para desenvolvimento (`EMAIL_LOG_FILE`); `PUBLIC_BASE_URL` define a base do link. Os logs trazem só finalidade, estado do provedor e um prefixo do hash do e-mail, sem o endereço nem o token. Chaves e segredos não aparecem na representação de depuração da configuração.
- Antispam: limite por IP (5/h) e por e-mail canonicalizado (3/h, alias `+etiqueta` e pontos do Gmail contam como o mesmo), honeypot silencioso, bloqueio de domínios descartáveis (`REGISTO_DOMINIOS_BLOQUEADOS` acrescenta a lista), Turnstile opcional (`TURNSTILE_SECRET`, `TURNSTILE_SITE_KEY`) e erros com código estável (`registration_closed`, `terms_required`, `email_invalid`, `email_domain_blocked`, `captcha_failed`, `email_token_invalid`, `email_taken`). Atrás do Nginx, `TRUSTED_PROXY=true` faz o limite por IP usar o `X-Real-IP` do proxy (só com peer em loopback); o modo `aberto` em produção exige `EMAIL_API_KEY`, `EMAIL_FROM`, `PUBLIC_BASE_URL` HTTPS e `TRUSTED_PROXY`.
- Migração `0026_email_registration.sql` (aditiva): tabela `email_verification` e colunas nulas `email`, `email_canonical`, `email_verified_at`, `terms_accepted_at` em `account`, com índice único parcial no e-mail canonicalizado. Verificações expiradas são apagadas a cada 15 minutos. Contas existentes ficam sem e-mail; o `/auth/me` devolve o e-mail só à própria conta.
- Contas existentes e clientes sem `email_token` continuam a usar o fluxo de convites.
- A configuração inicial identifica a primeira conta como Administrador da instância, recomenda a chave de recuperação e mostra o papel na conta. `GET /api/instance/status` expõe apenas se a instância ainda está vazia, com limite por IP; o cadastro e `/health` mantêm seus contratos.
- `npm run verify:brand`: falha com qualquer «Mesa/mesa» visível fora da lista de itens inalterados e dos caminhos históricos.
- `npm run verify:legacy-cleanup`: testes do módulo de limpeza da instalação anterior (`frontend/electron/legacy-cleanup.ts`), que não toca a pasta de dados.
- `npm run verify:icons` agora também confere os mestres do logo (1024×1024, RGBA, monocromático com transparência) e os ícones do app.

### Changed

- O produto passa a chamar-se **Parley** (antes Mesa): catálogos i18n (pt-BR e en), `<title>`, textos da interface, README, notas da release, mensagens dos scripts de instalação e documentação operacional (`docs/deploy-producao.md`, `docs/operar-instancia.md`, `docs/desktop-release.md`). Servidores já criados mantêm o nome que têm.
- Novo logo (urso com cabeça em forma de balão de conversa) e novo conjunto de ícones gerado a partir dos mestres de `docs/v2/parley_logo/` com `scripts/generate-parley-icons.sh`: `logo.png`, `emblem.png`, `favicon.png`, `apple-touch-icon.png` e `frontend/electron/icons/` (PNGs de Linux de 16 a 512 px e `.ico` do Windows).
- Backend: User-Agent do unfurl, prefixo do arquivo de gravação e canal de voz criado por omissão passam a Parley. A recovery key baixada passa a `parley-recovery-key.txt`.
- Instaladores e artefatos da release: `Parley-…` (Windows e macOS) e `parley-chat-app-…` (Linux), com `SHA256SUMS`; o workflow `desktop-release.yml` e os scripts `install-mesa.sh` e `install-mesa.ps1` localizam os nomes novos, e o atalho do Linux e do macOS se chama Parley.
- Na primeira abertura empacotada, o Parley pede consentimento para remover a instalação anterior do Mesa. Pacotes que exigem elevação têm instrução manual. A pasta de dados do Mesa nunca é apagada.
- **BREAKING:** o desktop usa `com.parley.desktop` e um perfil novo. Informe novamente a instância e entre; chaves de canal de voz coladas manualmente precisam ser repostas. Os dados antigos do Mesa permanecem no disco.
- **BREAKING:** variáveis `MESA_*` passam a `PARLEY_*` (`PARLEY_PRODUCTION`, `PARLEY_ENV`, `PARLEY_RATE_LIMIT_DISABLED`); o backend recusa iniciar com as antigas. Atualize o arquivo de ambiente antes de reiniciar o serviço.
- **BREAKING:** scripts e pacotes Linux usam `parley-chat-app`. Reexecute o script de instalação a partir do repositório para localizar os novos artefatos.
- Inalterados por compatibilidade criptográfica e de dados: rótulos `mesa-recovery-v1` e `mesa-invite-seed-v1`, chaves `mesa.*` do `localStorage`, protocolo `mesa://`, canais IPC `mesa:*`, header `x-mesa-media-type` e `__MESA_NATIVE__`.
- Versão do produto **1.4.0** em `frontend/package.json`, `backend/Cargo.toml` e `frontend/electron/package.json`.

## [1.3.5] - 2026-10-16

### Changed

- The call popout window can shrink to 240×180. The previous floor was 640×480.
- In a narrow, tall popout, participants stack in a single column that fills the width. Wider proportions keep the equal-tile grid used before.
- Product version is now **1.3.5** in `frontend/package.json`, `backend/Cargo.toml` and `frontend/electron/package.json`.

## [1.3.4] - 2026-10-12

### Fixed

- Opening a voice channel no longer rebuilds that screen every time the channel list refreshes. That loop froze the window as soon as the channel was opened.

### Changed

- Product version is now **1.3.4** in `frontend/package.json`, `backend/Cargo.toml` and `frontend/electron/package.json`.

## [1.3.3] - 2026-10-12

### Changed

- Joining a voice or video channel plays the arrival sound for the person who just joined, whether the call was empty or someone was already there. People already in the call still hear someone else arrive. Rejoining because the channel's end-to-end encryption setting changed does not play it. The call popout does not play it.
- Windows installers are named `Mesa-<version>.exe` and `Mesa-<version>.msi`.
- Product version is now **1.3.3** in `frontend/package.json`, `backend/Cargo.toml` and `frontend/electron/package.json`.

### Fixed

- Leaving a call clears the deafened state. A mention heard after the call is no longer silenced by a deafen that belonged to the call that already ended. Deafen during an active call still silences sounds.
- The Linux install script takes the AppImage icon from the archive root, then from the icon theme. A package that only ships 32, 64 and 128 pixel icons still installs a desktop icon.

## [1.3.2] - 2026-10-12

### Added

- **Typing indicator**: on an open text channel, the names of other members who are typing appear in a reserved line just above the composer. The line does not cover messages, the reply bar, mention suggestions, or "Jump to present". The person typing does not see their own name. The signal carries only the channel, the signed-in account and whether they are typing. It is not stored. It stops when the field is cleared, the message is sent, the window is hidden, the channel changes, or a few seconds pass without a renewal. A member who cannot write, or who is muted, does not announce typing, and a member who cannot read the channel does not receive it.
- `npm run verify:typing` checks the announce cadence, who is shown, and that a closed socket does not queue a typing frame.
- **Manual desktop update**: the packaged app checks the latest published GitHub release at startup and every six hours. When a newer version exists, a persistent bar links to that release. The app does not download or run an installer.
- **Install scripts**: `scripts/install-mesa.sh` (Linux and macOS) and `scripts/install-mesa.ps1` (Windows) install the latest published release and can be run again to update. They check the installer SHA-256 against `SHA256SUMS` before installing. A release without that file is installed by downloading it directly.
- The desktop release workflow writes `SHA256SUMS` for the six installers and attaches it to the draft GitHub Release.
- On the desktop sign-in and create-account screens, "Switch instance" forgets the saved address and session and returns to the instance address screen. The account menu and the unlock screen already offered this. The browser client served by an instance does not show it.

### Changed

- An instance address without a scheme is read as HTTPS. An `http://` address is refused. The field placeholder is a host name, such as `chat.exemplo.com`.
- Product version is now **1.3.2** in `frontend/package.json`, `backend/Cargo.toml` and `frontend/electron/package.json`.

### Fixed

- Invite links created in the desktop app use the saved instance address (`https://…`), so the person who opens the link can create an account. They are no longer `mesa://` links.
- When someone joins a voice channel, or turns a camera on, the people already in that channel see it immediately. Leaving the channel and coming back is not required. A slower occupancy reply that started earlier cannot replace that live update.
- The call popout no longer plays the room audio. The person speaking no longer hears themselves back, and the other participants are not heard a second time on top of the main window.
- Closing the popout waits until that window has closed before the main window treats the call as local again. A late close notice does not clear a popout that was opened afterwards. While the call is in the popout and you are looking at another channel, the main window no longer shows the "call is elsewhere" card.
- The members button uses the three-person icon from the design. The icon for several groups is unchanged.
- The resting account strip at the bottom of the channel list matches the design: smaller avatar, display name in the display face, handle in the variant color, and a square settings button.
- Linux packages take their icon from `frontend/electron/icons/`.

## [1.3.1] - 2026-10-12

### Changed

- On Linux, the installed binary, the deb and rpm package names, the AppImage, deb and rpm file names, and the installed desktop entry are `mesa-chat-app` instead of `mesa` or `Mesa`. The short name collides with the Mesa 3D graphics packages that ship on a typical Linux install. The window title, the dock name and the app id stay Mesa and `com.mesa.desktop`. Windows and macOS installers keep the Mesa file names.
- `frontend/package.json`, `backend/Cargo.toml` and `frontend/electron/package.json` still say **1.2.0**. This changelog section is 1.4.0; those version fields were not changed.

## [1.3.0] - 2026-10-12

### Added

- `npm run verify:icons` checks that every icon name used in the frontend maps to a Lucide glyph.
- `npm run verify:popout-grid` checks how the popout grid picks columns and rows for a given window size.

### Changed

- Icons are inline Lucide SVGs (24×24 grid, 2px stroke) instead of the Material Symbols icon font. The Google Fonts request no longer loads Material Symbols. Active and inactive states still come from color and the container. A filled glyph is only used where the interface already asked for one, such as the voice indicator on the server rail.
- In the call popout, when no shared screen is in focus, every participant tile is the same size and the grid fills the window. Resizing the window, or someone joining or leaving, recalculates the tiles. There is no leftover empty band and no scrollbar. A shared screen in focus keeps the spotlight layout. The grid in the main window is unchanged.
- "Jump to present" appears whenever the message list is scrolled away from the bottom. The count appears only when new messages have arrived since then. Clicking the pill scrolls to the bottom and hides it. A message you just sent still follows the bottom, so the pill stays hidden.
- `frontend/package.json`, `backend/Cargo.toml` and `frontend/electron/package.json` still say **1.2.0**. This changelog section is 1.3.0; those version fields were not changed.

### Fixed

- The top-bar search button and the theme switch use an 8px corner radius. The theme buttons inside the switch use 4px. The channel search panel and the notifications panel use 16px.
- In the account menu, the display name uses the on-surface color and the handle uses the secondary color.
- The call bench label includes a seat icon.

## [1.2.2] - 2026-10-11

### Added

- **Call popout**: in the desktop app, "Open in a new window" opens a second operating-system window with the call grid. That window joins the same LiveKit room on its own, view only, and does not take a seat or publish media. While it is open, the main window shows that the call is elsewhere and can bring it back. The web app does not offer the button.
- **Popout viewer token**: `POST /api/channels/{id}/voice/popout-token` issues a hidden, subscribe-only LiveKit token for an account that is already in the channel. It does not register occupancy, assign a grid slot, or broadcast `grid.updated`. The popout identity is `{account_id}:popout`.
- **Screen share picker**: on X11 the desktop app lists screens and windows in its own picker. On Wayland it keeps the system portal.
- **Desktop installers**: `electron-builder` is configured for Linux AppImage, deb and rpm, Windows NSIS and msi, and a macOS dmg. The Desktop release workflow builds the Electron app, checks that a `v*` tag matches `frontend/electron/package.json`, and attaches the installers to a draft GitHub Release. A manual run only uploads workflow artifacts.
- `npm run verify:http-timeout` checks the default JSON request timeout.

### Changed

- The Desktop release workflow packages the Electron shell. It no longer expects the Tauri project removed in 1.2.1. Release notes are in [docs/desktop-release.md](docs/desktop-release.md).
- `frontend/package.json`, `backend/Cargo.toml` and `frontend/electron/package.json` still say **1.2.0**. This changelog section is 1.2.2; those version fields were not changed.

### Fixed

- Opening the call popout no longer depends on the channel custody key. The window uses the server key of the live call, so a call with E2EE off can open it, and a call with E2EE on opens it when that key is already on the device.
- JSON requests that do not bring their own abort signal stop after 15 seconds. A saved instance that never answers no longer leaves the desktop app on "Loading…". Attachment, avatar and server-image uploads are not cut off by that timer.
- When the popout cannot join the room, the window shows the call error, with "Try again" and "Close window", instead of an empty grid.
- The desktop app disables HTTP/3. On this Chromium build a request to a Cloudflare instance could sit for about a minute and return HTTP 524, which held startup on the loading screen. HTTP/2 answers immediately. Voice and video still use WebRTC.

## [1.2.1] - 2026-10-10

### Added

- **Electron desktop shell**: the desktop client is now an Electron window (`frontend/electron/`) instead of Tauri. It opens at 1280×800 (minimum 960×640), uses the existing Mesa icons, and keeps the native window frame. The instance URL and session token are stored in `mesa-instance.json` under the app user-data directory. Requests to the configured instance receive `Authorization: Bearer`; links outside the app open in the system browser.
- **WebSocket subprotocol session**: the backend accepts the same session token on `Sec-WebSocket-Protocol`, after the session cookie and `Authorization`. The native client opens the socket with `new WebSocket(url, [token])`. The upgrade response echoes the offered protocol name so Chromium completes the handshake; that echo does not choose the session.
- **Local Electron package**: `npm run electron:build` produces an unpacked Linux build with `electron-builder` (`frontend/release/linux-unpacked/`). Installers for Linux, Windows and macOS are still the separate packaging work.

### Changed

- Native REST calls use the browser `fetch` and the bearer token. Realtime always uses the standard `WebSocket`. The web app still authenticates with the session cookie on its own origin.
- `docs/arquitetura-tecnica.md` notes that a single Rust binary for client and server remains a long-term vision. The desktop client is Electron; only `backend/` is Rust.
- The manifests in `frontend/package.json` and `backend/Cargo.toml` still say **1.2.0**. This changelog section is 1.3.0; those version fields were not changed.

### Removed

- The Tauri shell at `frontend/src-tauri/` and the `@tauri-apps/*` dependencies. The approved icons now live in `frontend/electron/icons/`.

## [1.2.0] - 2026-10-09

### Added

- **Desktop client**: a Tauri shell for Linux, Windows and macOS uses the existing frontend, with a native window, Mesa icons and network permissions for a user-selected server. The desktop app remains a client; the backend runs on the selected instance.
- **Instance connection**: on first launch, the desktop app asks for an instance URL, checks its `/health` endpoint and remembers the choice. Signed-in users can switch instances. REST requests, protected images and realtime connections use the selected instance; the web app continues to use its own origin.
- **Native session transport**: login, registration and both account-recovery paths include `session_token` in their JSON responses. REST and WebSocket authentication accept the same session through `Authorization: Bearer` when no valid session cookie is present. Logout and password changes revoke native sessions through the existing session mechanism.
- **Desktop packaging configuration**: a GitHub Actions workflow is configured to build AppImage, deb and rpm packages on Linux, msi and exe installers on Windows, and app and dmg bundles on macOS. Tag-triggered releases are created as drafts; manual runs keep artifacts in the workflow. Release instructions are in [docs/desktop-release.md](docs/desktop-release.md). The project now declares the AGPL-3.0-only license. Cross-platform release artifacts have not yet been verified by a completed release run.

### Changed

- Product version is now **1.2.0** in the backend, web frontend and Tauri manifests.
- Native HTTP and WebSocket traffic uses the configured instance and bearer token; the browser client retains cookie-based authentication. Protected avatar and server images load through authenticated requests in the native client.

## [1.1.1] - 2026-10-09

### Added

- `npm run verify:picker-placement` checks which side the reaction emoji picker opens on.

### Changed

- Product version is now **1.1.1** for the backend crate and the frontend.

### Fixed

- The reaction emoji picker opens below the button when there is room and above it when there is not, without moving the message list. When neither side fits, it opens on the larger side at a reduced height and the emoji grid scrolls inside the picker.
- On a narrow window the same picker stays inside the visible message list. It keeps its 320px width when that fits, and shrinks only when 320px would run off the left edge.

### Removed

- The disposable phase-0 `spike/` prototype (not part of the product).
- The unused root copy `imgs/logo.png`. The logo served by the app remains `frontend/src/assets/logo.png`.

## [1.1.0] - 2026-10-09

### Added

- **Password recovery** (item 18 of the backlog): there is now a way back in when the password is lost, without a server ever seeing the plaintext password or the identity's private key.
  - **Operator-assisted reset** (new identity): `reset-code <handle> [--ttl-minutes N]` CLI subcommand (`backend`) issues a single-use, time-limited code, printed once and stored only as a hash. `POST /api/auth/recovery/code/redeem` swaps `password_hash` and identity atomically, clears any recovery key, revokes every session, and opens a new one; failed attempts are rate-limited per account (5/hour) in addition to the existing per-IP limit. Documented in [docs/operar-instancia.md](docs/operar-instancia.md).
  - **Recovery key** (preserves identity): an optional client-generated recovery code (≥128 bits), shown once at registration or created later from "My account", wraps the identity vault independently of the password. `POST /api/auth/recovery/key/challenge`, `/key/start` and `/key/redeem` use single-use, short-lived challenge/ticket signatures so no reusable proof crosses the network; `PUT /api/auth/recovery-key` creates or rotates the key (requires the current password).
  - **Change password** (`PUT /api/auth/password`, authenticated): re-wraps the same identity with a new password, keeps the calling session, revokes the others.
  - Frontend: public `/recover` screen (both paths), recovery-key setup step in registration and invite acceptance (confirm "I saved it" before the account is created), "Change password" and "Recovery key" cards in "My account", corrected "Recover identity" warning copy on the unlock screen.
  - Backend storage/routes are additive; an older client keeps registering, logging in and using the app unchanged.
- **Server key-fork fix**: `POST /api/servers/{id}/key-envelopes` now checks, writes and updates handoff state in one transaction — first writer wins, identical resubmission is idempotent, anything else gets `409`. `GET /api/servers/{id}/key-envelopes/exists` lets the client know whether a key already exists in scope before deciding to mint one, so a member (in particular an owner who just reset their identity) waits for handoff instead of generating a diverging key. See [docs/e2ee-gaps.md](docs/e2ee-gaps.md).
- **Offline invitation key handoff**: new invitation links carry an ephemeral, sealed copy of the server key in the URL fragment, which never reaches the backend. Invitees can publish their own key envelope and start using the server without waiting for another member to connect. Old links and account recovery still use the online fallback; pending handoffs are replayed when a synced member connects. Backend migration `0024` adds an optional invite seed.
- **Message reactions**: use the existing emoji picker on text, attachment, and reply messages. Reactions are grouped into pills with counts, author names, a highlight for your own reaction, and optimistic toggling. SQLite migration `0025`, new add/remove REST endpoints, and `reaction.added`/`reaction.removed` WebSocket events persist and synchronize them. The backend accepts only codes from the existing emoji set.

### Changed

- The "Esqueceu o cofre?" link on the login screen is now "Esqueci a senha" / "Forgot password" and opens `/recover` — the old copy only explained unlocking, not recovery. The "Recover identity" confirmation no longer claims total history loss; it explains when history comes back (a synced member re-seals the key) and when it does not.
- Consecutive messages from one sender remain in a visual group only while each gap is at most five minutes. A longer gap starts a new group with its own avatar and heading.
- The current SolidJS client lives in `frontend/`; the former v1 client is available through Git history, not a separate source directory.

### Fixed

- An authenticated account outside a server now gets `403` when requesting an existing channel's history or performing another channel action, matching the server isolation rule. Missing channels and channels hidden from a member still return `404`. This changes the error status for nonmembers who previously received `404`.

## [1.0.0] - 2026-10-03

First release of the rewritten client. Frontend v2 replaces v1 as the production client; the backend stays compatible (same origin, same `Session` cookie, so existing sessions survive the switch) and only gains additive changes.

### Added

- **Frontend v2** (SolidJS, in `frontend/`): complete rewrite with the Mesa visual identity, light and dark themes (system, light, dark), pt-BR and en, and a responsive layout with a drawer on narrow screens. Cut-over procedure and rollback in [docs/deploy-producao.md § 14](docs/deploy-producao.md#14-corte-para-o-frontend-v2-e-rollback); closing audit in [docs/v2/closing-report.md](docs/v2/closing-report.md).
  - **Sign-in and identity**: login, registration with an editable invitation code (also filled from the URL), vault unlock on a new device and identity recovery; client-side identity vault (NaCl key pair, Argon2id, AES-GCM, IndexedDB).
  - **Shell**: server rail, sidebar, top bar (instance, E2EE chip, search, theme switch, notifications, avatar), user panel and members panel grouped by role and presence.
  - **Server and channel administration**: create servers and channels with key custody, server settings (members, roles and permissions, server image, welcome message, delete), channel settings (rename, delete, access rules and effective access inspector, mute members), and invitations with onboarding for guests.
  - **Text chat**: day separators and grouping, replies, delete by permission, `@handle` mentions, image attachments decrypted on the client with a lightbox, link previews, emoji picker and `:shortcode:` completion, read-only and muted states, "jump to present" pill, search (free text or `#channel term`) and a notifications dropdown with deep links.
  - **Voice and video**: pre-join screen (green room) with preview and device calibration, Audio & Video settings, LiveKit call session with call controls, camera blur, speaking indicators, inline voice roster in the sidebar, channel E2EE status and re-enable flow, Composition view (named layouts, 2 to 8 positions, scene editor) and Grid view (with screen-share spotlight), and a floating call PiP.
  - **My account**: display name, photo, language, and audio and video preferences.
- **Return to the last channel**: closing the settings goes back to where you were. The server settings (close icon and Esc) open the last channel of that server, and My account ("Voltar à Mesa" and Esc) opens the last channel opened anywhere. The memory is per account, stays on the device, survives reloads and is forgotten when the channel is deleted. If the channel is gone or inaccessible, the server (or home) opens as before. The voice channel opens its pre-join screen without joining the call. Esc while editing the display name now cancels the edit.
- **Mention @todos**: new role permission "Mencionar @todos" (off by default; the owner always has it). With it, `@todos` in a text channel notifies every member who can see the channel (no 20-mention limit, never the sender); without it the text stays plain. Backend: `can_mention_everyone` on roles and `mention_everyone` / `mentions_everyone` on messages (migration `0022`, additive).
- **Sound effects**: short sounds for a new mention or reply and for someone joining your call, with an on/off switch and preview in Audio & Video; silent when deafened, when the channel is already in view, or when the file is missing.
- **Backend (additive, backwards compatible)**: `GET /api/invites/{code}/handle-available` (handle availability during invite onboarding, rate limited) and `GET /api/channels/{id}/voice/channel-key` (sealed channel key, custodian only, used to validate re-enabling E2EE).
- Channel rows highlight entirely on hover.
- Verification scripts in `frontend/`: `npm run verify:i18n-keys`, `verify:sound`, `verify:mentions` and `verify:last-channel`.

### Changed

- Product version is now **1.0.0** for the backend crate and the frontend (v2 was developed as `0.1.0`).
- Closing audit of the rewrite: light mode and mobile reviewed screen by screen (contrast, horizontal overflow, touch targets), i18n parity between pt-BR and en checked by `npm run verify:i18n-keys`, functional parity and visual fidelity tracked in [docs/v2/parity-checklist.md](docs/v2/parity-checklist.md) and [docs/v2/AUDIT-fidelity.md](docs/v2/AUDIT-fidelity.md).

### Removed

- **Frontend v1** was removed from the repository at the cut-over; v2 now lives in `frontend/`. The rollback target is the 0.8.1 commit (`b0a65d1`).
- `npm run check:v1-overlap` stopped being meaningful with v1 gone (it measured independence from v1).

### Fixed

- **Camera off really releases the camera**: the blurred preview (green room and Audio & Video) kept a copy of the camera track alive, and switching the camera on and off quickly in a call could leave it on.
- **Guests without a role can speak in voice channels** and attach images: the client treated "no role" as "no permission" for permissions that are on by default.

## [0.8.1] - 2026-09-11

### Added

- **Display name**: optional public presentation name on accounts (`PATCH /api/auth/display-name`); settings in account menu; peers see it on members, chat, and voice surfaces while username stays under «Ligado como» and in `@mentions` ([099-user-display-name](specs/099-user-display-name/)).

### Fixed

- **Voice call audio**: remote mic playback via session-owned audio host (works with PIP / leaving the channel page); retry play on undeafen; ensure mic publish when preferred on ([096-voice-audio-presence](specs/096-voice-audio-presence/)).
- **Cam-off call presence**: joiners without camera appear in Composition bank and Grade; roster lists all live occupants; refresh on participant connect / audio subscribe ([096-voice-audio-presence](specs/096-voice-audio-presence/)).
- **Floating call PiP** no longer paints under the top bar; open top-bar menus still stack above the PiP ([098-pip-above-topbar](specs/098-pip-above-topbar/)).
- **Peer screen share**: remote Grade screen tiles get live video (attach-before-clear + layout burst on host/list changes); share/system audio re-attaches on the session host; channel remount uses `dispatchTrack` ([097-fix-peer-screen-share](specs/097-fix-peer-screen-share/)).

## [0.8.0.1] - 2026-09-11

### Changed

- Shell chrome: hairline `border` (`var(--color-divider)`) on topbar, server rail, sidebar header, channel list (`.sidebar-nav`), and user panel.

### Notes

- Product / frontend label **0.8.0.1**; backend crate version is **0.8.1** (Cargo requires SemVer `MAJOR.MINOR.PATCH` and rejects a fourth numeric segment).

## [0.8.0] - 2026-09-11

### Changed

- **Mesa à Vela visual identity**: amber primary + jade security (E2EE) ramps, parchment/ink surfaces, self-hosted Manrope UI + Fraunces place type (voice title, server name, Auth brand only); voice header `⋯` for Editar cena + blur; five camera seat tones + amber speaking (static under reduced motion); pill composer + circular send ([095-mesa-vela-reskin](specs/095-mesa-vela-reskin/)).
- Voice **Composição / Grade** control restyled as prototype filled pill segment (solid amber active thumb, dark ink label) instead of outline radios.

## [0.7.1] - 2026-09-11

### Fixed

- Leaving a call with camera on no longer leaves a **frozen last frame** on Grade, Composition, or floating PIP; scrub DOM videos on unsubscribe/disconnect and prune PIP tiles on hangup ([094-clear-left-camera-tile](specs/094-clear-left-camera-tile/)).

### Changed

- **User panel layout**: always use the two-row stacked style (controls upper, identity + Settings lower); overflow measure from 084 removed; show read-only current channel name between handle and Settings (live call channel when in call, else open channel) ([093-user-panel-fixed-layout](specs/093-user-panel-fixed-layout/)).
- **Reverted Mesa à Vela (089)**: restore blurple/cool-grey/Inter identity; voice header Editar cena + blur visible again; remove place type, seat tones, pill composer, jade E2EE chip, Manrope/Fraunces assets ([090-revert-mesa-vela](specs/090-revert-mesa-vela/)).

## [0.7.0] - 2026-09-10

### Added

- **Screen share** on voice/video channels: LiveKit publish (detail hint + optional system audio); occupancy `screen_on`; Grade-only start/stop control and screen tiles; Composition keeps cameras (share audio still plays); indicators on Grade seg + sidebar channel item; local spotlight + screen-priority layout; no auto mode switch / scene restore ([082-screen-share](specs/082-screen-share/)).

### Changed


- Grade layout: screen shares are equal tiles in one unified grid with cameras (order: all cams, then all screens); removed fixed screen/camera bands; screen chips show handle + share affordance; spotlight enlarges a screen cell inside the grid ([083-grade-screen-tiles](specs/083-grade-screen-tiles/)).
- **User panel overflow**: when call icons would crush the handle below a min readable width, controls move to a centered upper row (Settings stays with identity); taller panel reflows the channel list upward ([084-user-panel-stack](specs/084-user-panel-stack/)).
- Grade **screen-share tiles** show the full shared frame (`contain` + dark letterbox) instead of webcam fill/crop; camera tiles unchanged ([085-screen-share-fit](specs/085-screen-share-fit/)).

### Fixed

- Grade **screen spotlight** no longer crushes/hides the share: spotlight uses main stage + bottom filmstrip instead of grid span enlarge ([086-fix-spotlight-layout](specs/086-fix-spotlight-layout/)).
- Voice **ghost occupants** after refresh/tab close: keepalive leave on unload + periodic server stale occupancy sweeper with broadcast ([087-disconnect-on-unload](specs/087-disconnect-on-unload/)).
- Ending **screen share** removes the Grade screen tile and share indicators (LiveKit unsubscribe clears `remotesScreen`; no leftover empty «Tela» cell) ([088-clear-ended-screen-tile](specs/088-clear-ended-screen-tile/)).
- **Webcam blank** in Composition/Grade after screen-share layout work: unify local preview with session, notify page on mid-call cam enable, rebind on tile/slot mount so leave/rejoin or start-share is not required to show cameras ([091-fix-webcam-attach](specs/091-fix-webcam-attach/)).

## [0.6.0] - 2026-09-08

### Added

- Frontend **multi-idioma** EN + pt-BR (custom catalogs, browser detect + `mesa.locale`, Account menu language control; system role labels translate; user content stays raw) ([074-i18n-en-ptbr](specs/074-i18n-en-ptbr/)).
- Product **version label** (`X.Y.Z` from package): Auth brand footer + under TopBar «Mesa»; FE/BE manifests for this release **0.6.0** ([076-app-version-label](specs/076-app-version-label/)).
- **Member join welcome** (system chat announce on invite accept/register): destination owner channel → `#geral` → per-invite channel; owner GET/PATCH `/api/servers/{id}/welcome`; centered FE system rows ([077-member-join-welcome](specs/077-member-join-welcome/)).
- **Discord-style user panel**: identity (handle / Online); mic · deafen · camera · settings; leave while in call; channel-list collapse deferred ([078-user-panel-discord](specs/078-user-panel-discord/), [081-panel-cam-header-blur](specs/081-panel-cam-header-blur/)).
- **Chat image lightbox**: click message attachments to view full decrypted image; fit + zoom/pan; Escape/backdrop/X close; prev/next within the same message (no wrap, zoom reset); download control ([079-chat-image-zoom](specs/079-chat-image-zoom/)).

### Changed

- Voice **call chrome**: camera on the user panel (session preference drives JOIN; pre-join is JOIN-only); blur as header select (none / light / strong); removed in-call bottom bar and stage mode ([080-call-controls-restore](specs/080-call-controls-restore/), [081-panel-cam-header-blur](specs/081-panel-cam-header-blur/)).
- Mic and deafen work **out of call** as browser-session preferences; joining a call inherits that state ([080-call-controls-restore](specs/080-call-controls-restore/)).

### Fixed

- Leave call always available from the user panel while live; mid-call camera/blur reachable after entering without camera ([080-call-controls-restore](specs/080-call-controls-restore/), [081-panel-cam-header-blur](specs/081-panel-cam-header-blur/)).
- User-panel call control sizing/alignment (32×32 peers; stage + collapsed-channels layout) ([075-panel-cam-ctrl-align](specs/075-panel-cam-ctrl-align/)).

## [0.5.0] - 2026-09-08

### Added

- Unicode **emoji** in channel names and chat; composer **emoji picker** + `:shortcode:` suggest (no auto-replace); in-field chrome with attach left and emoji + paper-plane send right ([070-emoji-hypertext-picker](specs/070-emoji-hypertext-picker/)).
- Message body **@handle** chips (background + bold) for other members; click opens members panel when available ([067-mention-handle-style](specs/067-mention-handle-style/)).
- Composer **@ mention autocomplete**: picker of channel viewers (excludes self), dynamic filter, keyboard select; `GET /api/channels/{id}/mentionables` ([065-mention-autocomplete](specs/065-mention-autocomplete/)).
- Message **@mentions** (client metadata, E2EE-safe), **replies** (`reply_to_message_id`), durable **Menção/Resposta** notifications (migration `0018`), TopBar list + deep-link `?msg=`, personal highlight until viewed, stick-to-bottom + «Saltar para o presente» ([062-message-mentions-replies](specs/062-message-mentions-replies/)).
- Text channel **day separators**: inline dash line with **Hoje** / **Ontem** / full PT date; sticky label while scrolling (hidden when inline is at top); local TZ; no empty-day lines ([061-channel-day-separators](specs/061-channel-day-separators/)).
- Permissions parity phase 1: role **hierarchy** (`position`), channel overwrites **Allow/Deny** with «todos os membros», denial reason codes, and admin **access inspect** (`0017`) ([060-permissions-parity-phase1](specs/060-permissions-parity-phase1/)).
- Automatic system role **Dono** for the server creator (`is_system`, full caps, migration `0016` backfill); protected from delete/edit/reassign; members UI locks owner and hides Dono from other pickers ([059-server-owner-role](specs/059-server-owner-role/)).
- Channel mute (timeout): role cap **Silenciar membros**, per-channel duration presets/custom, composer blocked until `ends_at`, unmute from members panel; kick remains membership-only (account retained) ([058-channel-mute-member](specs/058-channel-mute-member/)).
- Server settings shell: gear/name → `/servers/:id/settings` with grouped nav (Membros, Perfis page, Imagem, Apagar), placeholder home, TopBar X exit; legacy members/permissions redirects ([056-server-settings-shell](specs/056-server-settings-shell/)).
- Channel rename via double-click / double-tap on the sidebar name; `PATCH /api/channels/{id}` accepts `name` for owner ∪ creator ∪ **Gerenciar canal** ([054-channel-rename](specs/054-channel-rename/)).
- Members manage page, session presence roster (Online/Offline by role), and server-name menu (**Membros** + **Perfis**) with single-role-per-member model and migration `0014` ([052-members-role-assignment](specs/052-members-role-assignment/)).
- Server roles with channel-creation capability, public/private channel visibility, account/role ACLs, effective text/voice permission enforcement, owner-only member removal, and matching role/ACL/privacy controls in the frontend ([047-server-channel-permissions](specs/047-server-channel-permissions/)).
- Dedicated role-permissions page (Geral/Texto/Voz toggles + Save/`returnTo`), expanded `server_role` capability flags (migration `0013`), and backend enforcement for invites, manage channels/roles, delete-others, attachments, kick, and voice ([047-server-channel-permissions](specs/047-server-channel-permissions/) Phase 10).

### Fixed

- Text chat no longer freezes after idle: WebSocket auto-reconnect, incremental message catch-up, and a non-modal delivery banner ([069-idle-chat-stall](specs/069-idle-chat-stall/)).
- TopBar **Notificações** dropdown no longer clipped by the header: `.topbar` overflow/stacking so the panel paints above the shell; scrollable `max-height` on long lists ([066-topbar-notif-panel](specs/066-topbar-notif-panel/)).
- Typing a valid `@handle` in text chat notifies again: send resolves mentions from the channel mentionables roster (same source as the picker), not a silent empty set ([065-mention-autocomplete](specs/065-mention-autocomplete/)).
- Sidebar invite button respects role **Criar convites** (not owner-only); role-management gear stays owner-only ([050-invite-permission-ui](specs/050-invite-permission-ui/)).

### Changed

- Roles manage card heading shows **name only** (no «posição N» / «(sistema)» in `.permission-card-heading`) ([073-role-card-name-only](specs/073-role-card-name-only/)).
- Channel names: max **32** characters, spaces → `-` while typing (create/rename); reject empty/hyphen-only; BE enforces on create/PATCH. Private sidebar **lock** on the right with **clear name reserve** (fade only in that band); rename/create fields do not scroll the sidebar horizontally ([072-channel-name-lock](specs/072-channel-name-lock/)).
- TopBar notifications: auto-clear durable Menção/Resposta when the target message enters the viewport; session unreads track per-message with **5+** aggregate per channel (mentions/replies always full); **Limpar** via `POST /api/notifications/read-all`; larger bell (24px); binary badge unchanged ([071-notif-seen-collapse](specs/071-notif-seen-collapse/)).
- TopBar notification list shows **channel name** + local when (`Hoje`/`Ontem`/`DD mmm HH:MM`) for durable items; session unseen shows name only (no UUID / Menção·Resposta labels) ([068-notif-channel-datetime](specs/068-notif-channel-datetime/)).
- Day-separator dash lines span the text-scroll content width (inside panel padding); sticky day chip sits flush at the scroll top as a compact pill ([064-day-sep-full-width](specs/064-day-sep-full-width/)).
- Channel ACL, rename, delete, and access inspect share one manage model: owner ∪ creator ∪ **Gerenciar canal** with role hierarchy vs creator; ACL PUT also requires outranking account/role subjects ([063-channel-acl-edit-parity](specs/063-channel-acl-edit-parity/)).
- Login and app theme follow the browser/OS by default; TopBar cycles Sistema → Claro → Escuro with local `mesa.theme` (including explicit `system`); cross-tab + OS sync; early `index.html` boot reduces FOUC ([057-system-theme-preference](specs/057-system-theme-preference/)).
- Server-name dropdown and rail context «Imagem / Apagar» replaced by settings shell navigation ([056-server-settings-shell](specs/056-server-settings-shell/)).
- Channel list can hide behind the Server Rail on desktop (also outside stage): peek strip opens only; header «Ocultar canais» closes; preference `mesa.channelsListExpanded` with legacy fallback ([055-channels-rail-drawer](specs/055-channels-rail-drawer/)).
- Production entry JS drops below 500 kB by lazy-loading LiveKit/voice (`loadVoiceRuntime` + route/PiP code-split); loading + retry UX on voice module failure; shared FE helpers (`apiError`, `capabilities`, `localPrefs`, `safeMedia`, …) and dedupe inventory ([053-frontend-build-optimize](specs/053-frontend-build-optimize/)).
- «Papéis do servidor» defines profiles only; member role assignment moves to Gerir membros; presence panel groups by Online/Offline then role ([052-members-role-assignment](specs/052-members-role-assignment/)).
- Topbar and auth brand use the Mesa logo image (`/mesa-logo.png`) instead of the solid accent mark; wordmark «Mesa» kept ([051-topbar-logo-image](specs/051-topbar-logo-image/)).
- Call controls (mic, deafen, camera/blur, leave) live only on the user panel whenever in a call — including on the voice stage; stage `.call-controls` bar and scene-recording UI removed (G1 backlog) ([049-panel-only-call-controls](specs/049-panel-only-call-controls/)).
- User panel spans the full left nav width (server rail + channel list) as one continuous card; server rail ends above the panel with `--shell-gutter`; thin `1px` + `--radius-lg` outline on the full `.app` chrome ([048-user-panel-span-rail](specs/048-user-panel-span-rail/)).
- Invite codes default to a **5-minute** TTL (`DEFAULT_INVITE_TTL_SECS=300`), cap at **10** successful uses, reject permanent creates, and invalidate legacy usable invites on migration ([046-invite-5min-window](specs/046-invite-5min-window/)).
- Public channels are always visible to all members; `visible_to_new_members` no longer hides public channels (hide via private + ACL) ([047-server-channel-permissions](specs/047-server-channel-permissions/) FR-008).

## [0.4.1] - 2026-09-06

### Changed

- Shell chrome uses inset rounded cards (topbar, server rail, sidebar header/nav/user-panel, main pane) with subtle uniform `--shell-gutter` gaps so corners stay visible ([045-shell-chrome-radius](specs/045-shell-chrome-radius/)).

## [0.4.0] - 2026-09-06

### Added

- Floating user panel at the sidebar bottom (avatar, online, handle, account menu); mic / deafen / camera+blur / leave share `VoiceSession` state and appear on exactly one active site (stage vs panel); TopBar account chip removed ([039-floating-user-bar](specs/039-floating-user-bar/)).
- Discord-like visual polish: self-hosted Inter typography; filled call-control glyphs; server-rail unread pill + voice indicator with durable `channel_read_state`; theme-aware `--shadow-float` and menu enter motion with `prefers-reduced-motion` ([037-discord-visual-alignment](specs/037-discord-visual-alignment/)).
- Floating voice call miniature (PiP) when leaving the stage for text: video preview or status fallback, drag-snap to four corners, coexists with the connected bar ([038-floating-voice-pip](specs/038-floating-voice-pip/)).
- Pre-join choice to enter a voice channel with camera or without (bank); joining without camera skips auto-slot; turning camera on later auto-assigns only in auto scene with a free slot ([032-voice-join-camera-choice](specs/032-voice-join-camera-choice/)).
- Nested voice roster shows mic + headphones icons with a shared speaking aura driven by LiveKit active speakers (in-call viewers only) ([033-voice-speaking-indicator](specs/033-voice-speaking-indicator/)).
- Speaking aura on the whole call-controls microphone button (same visual language as the roster; mute still blocks aura; labels unchanged) ([036-mic-ctrl-speaking-aura](specs/036-mic-ctrl-speaking-aura/)).

### Changed

- System-wide moderate–strong corner radius: `--radius-sm|md|lg` → 8/14/22px; Mesa theme box hardcodes mapped to tokens; pills (`999px`) and circles (`50%`) unchanged ([044-rounded-borders](specs/044-rounded-borders/)).
- Confirmed user-panel call controls (including leave) mount only while in a live voice/video call off-stage — no idle `is-disabled` chrome ([043-panel-calls-in-call-only](specs/043-panel-calls-in-call-only/); builds on [042](specs/042-panel-call-stage-ui/)).
- User panel call controls only show while in a voice call (off-stage); panel icons share the mic size; voice stage reclaims ~40–80px height via tighter margins/header/privacy chrome ([042-panel-call-stage-ui](specs/042-panel-call-stage-ui/)).
- Selecting a server navigates the main pane to that server’s last/first channel (or a blank joke screen when it has zero channels); last channel remembered per server in localStorage ([041-server-scoped-pane](specs/041-server-scoped-pane/)).
- Removed the shell «ainda na chamada» connected bar; off-stage chrome is the floating PiP only, with footer «Voltar à mesa» + red hangup icon (stay on current view; no mic/cam on PiP) ([040-remove-connected-bar](specs/040-remove-connected-bar/)).
- Scene editor side panel stacks slots / layout / bank by content (compact slots at top) instead of stretching section labels with equal `flex: 1` ([034-scene-editor-side-layout](specs/034-scene-editor-side-layout/)).
- Join/connect errors surface categorized Portuguese messages (permission / device / connection / generic) instead of raw browser text ([031](specs/031-voice-join-errors/)).
- Moving to another voice channel leaves the previous call and shows the dual pre-join actions again instead of auto-reconnecting with the previous camera mode ([032](specs/032-voice-join-camera-choice/)).

### Fixed

- Server rail / channel-list selection stays aligned with the main pane after switching servers (including empty-server joke view): no stale highlight on the previous server or channel ([041-server-scoped-pane](specs/041-server-scoped-pane/) US4).
- Voice join failures after occupancy upsert no longer leave a ghost occupant or orphan mic/camera capture: `abortFailedJoin` leaves the channel and stops local tracks; camera-only GUM failure joins audio-only with a PT warning ([031-voice-join-errors](specs/031-voice-join-errors/)).
- Leaving a voice call (stage, persistent bar, drop, unload, failed join) releases mic/camera via shared `releaseLocalCapture` before best-effort `leaveVoice` ([035-voice-leave-release-media](specs/035-voice-leave-release-media/)).

## [0.3.0] - 2026-09-05

### Added

- Production profile (`MESA_PRODUCTION=1` or `MESA_ENV=production`) refuses example LiveKit keys and requires `COOKIE_SECURE=true`; default `BIND` is `127.0.0.1:8080` ([024-security-hardening](specs/024-security-hardening/)).
- In-process login/register rate limit (10 requests / 60s / TCP IP) returning `429` `{ "error": "too many requests" }` ([024](specs/024-security-hardening/)).
- Security headers on all responses: `X-Frame-Options: DENY`, nosniff, `Referrer-Policy: no-referrer`, CSP with `frame-ancestors 'none'`; HSTS when cookie Secure or production ([024](specs/024-security-hardening/)).
- Auth / invite screens redesigned to the two-pane Mesa prototype layout (brand + form, dark chrome, tabs, field adornments, password visibility) ([027-auth-login-screen](specs/027-auth-login-screen/)).
- Nested roster of transmitting members (mic or camera on) under each voice channel, plus a shared call-session timer; occupancy lives on the Axum server (`voice_occupant` + `voice.occupancy`) ([028-voice-call-roster](specs/028-voice-call-roster/)).
- Persistent voice session in the shell: stay in the call while reading text, connected bar with Voltar à mesa / Sair, and moving to another voice channel ([028](specs/028-voice-call-roster/)).
- User profile photos and server images (JPEG/PNG/WebP, ≤1 MiB) with initials fallback on the topbar chip, member list, messages, and server rail; owner-only server image ([029-user-server-avatars](specs/029-user-server-avatars/)).
- Identity icon (photo or initials) to the left of the handle on the nested voice roster and text message groups; occupancy snapshot includes `has_avatar` ([030-voice-roster-avatars](specs/030-voice-roster-avatars/)).

### Changed

- Unfurl resolves DNS, blocks private/loopback/link-local IPs (including after redirects), and caps the body at 256 KiB; OG `image_url` is re-validated; the client only uses `http(s)` for preview images ([024](specs/024-security-hardening/)).
- Voice join `url` is always `LIVEKIT_WS_URL` (Host / `X-Forwarded-Host` ignored) ([024](specs/024-security-hardening/)).
- Server key envelopes: self-upsert allowed; another member only while `pending` and the caller is owner or `synced`; overwrite of a `synced` envelope is `403` ([024](specs/024-security-hardening/)).
- Nocturne fonts use `system-ui, sans-serif` (no Google Fonts CDN) ([024](specs/024-security-hardening/)).
- LAN/prod docs: `BIND=0.0.0.0:8080` must be explicit on the LAN; production section does not present example LiveKit keys as the recipe ([024](specs/024-security-hardening/)).

### Fixed

- First-operator flag is assigned inside a SQLite `BEGIN IMMEDIATE` transaction so two parallel empty-instance registers cannot both become initial operator ([024](specs/024-security-hardening/)).
- Voice leave (and move) frees the grid slot so the stage no longer shows people who already hung up ([028-voice-call-roster](specs/028-voice-call-roster/)).

## [0.2.0] - 2026-09-05

### Added

- Paste images into the text-channel pane (messages area + composer): pending attachments; text+image paste splits to pending + composer draft ([010-media-paste-webp](specs/010-media-paste-webp/)).
- Pasted static images converted client-side to WebP (quality 0.82); animated GIFs kept as GIF ([010](specs/010-media-paste-webp/)).
- Delete text-channel messages: author (own, no time limit), channel creator (any in that channel), or server owner (any text channel); hard remove + attachment cleanup; WS `message.deleted`; hover/focus «Apagar» + confirm ([011-text-message-delete](specs/011-text-message-delete/)).
- Shell SVG icon system (call controls, E2EE lock, voice channels, create/menu, topbar search/bell/settings) ([012-shell-iconography-typography](specs/012-shell-iconography-typography/)).
- Client-only topbar search (member servers/channels), session notifications from WS, and settings panel (theme + logout) ([012](specs/012-shell-iconography-typography/)).
- Topbar theme toggle with sun/moon icons reflecting the **current** theme ([013-topbar-scene-ux](specs/013-topbar-scene-ux/)).
- Account menu on user chip (read-only handle + logout with confirmation dialog) ([013](specs/013-topbar-scene-ux/)).
- Topbar search shortcut Ctrl+F / Cmd+F; in a text channel seeds `#nome ` (replaces field) ([014-search-channel-scope](specs/014-search-channel-scope/)).
- Channel-scoped search via `#canal termo`; distinct empty states (not found / text-only / no results) ([014](specs/014-search-channel-scope/)).
- Camera background blur (light / strong) on the published live-camera feed, visible to others and recordings; preference in `localStorage` ([015-camera-background-blur](specs/015-camera-background-blur/)).
- Selecting a topbar search hit jumps to that exact text message (centered), highlights it for ~3 s, and shows a non-modal toast if it cannot be found ([017-search-jump-highlight](specs/017-search-jump-highlight/)).
- Scene editor camera/slot count **N ∈ [2,8]** with parametric layouts (Mestre featured slot 0 + satellites, Faixa N-up, Painel balanced grid); reduce-N picker when occupied slots would be dropped; live stage updates only on Save ([018-scene-camera-count](specs/018-scene-camera-count/)).
- Hover or keyboard focus on a text-channel message highlights the full `.msg-block` (text + attachments) with `--hover`; distinct from the search-jump `.msg-highlight` ([021-message-hover-highlight](specs/021-message-hover-highlight/)).

### Changed

- Max attachment size lowered from 8 MiB to **5 MiB** (client + server) ([010](specs/010-media-paste-webp/)).
- Typography: `--font-mono` for copyable technical values; heading weights by level (h1–h3 vs h4–h6) ([012](specs/012-shell-iconography-typography/)).
- Call control labels stay in Portuguese across on/off states; width stabilized ([012](specs/012-shell-iconography-typography/)).
- Topbar search expands inline (icon → field + results popover); no modal just to type ([013](specs/013-topbar-scene-ux/)).
- Scene editor layout fills the voice pane: wide preview + ~296px side column (Protótipo v2) ([013](specs/013-topbar-scene-ux/)).
- Search without `#` covers all accessible text channels; placeholder documents `#canal termo` ([014](specs/014-search-channel-scope/)).
- Shared Dialog + form controls (`.input` / `.field`) restyled to Mesa tokens; create-channel/server «+» modals inherit look and live theme ([016-plus-create-modals](specs/016-plus-create-modals/)).
- Voice call **Câmera** control is split: main area toggles camera; a chevron opens Sem blur / Blur leve / Blur forte (shape on the chevron shows blur on) ([015](specs/015-camera-background-blur/)).
- Scene `layout_key` and `slot_count` are independent: API accepts e.g. mestre+6 / faixa+3; voice `grid_slot_count` provision range is **2–8** ([018-scene-camera-count](specs/018-scene-camera-count/)).
- Channel header **Membros** is an icon-only people-group control (selected while the list is open); server **Convite** is a person-plus icon to the right of the server name, **owner-only** ([019-members-invite-icons](specs/019-members-invite-icons/)).
- Call bar: Microfone and Câmera are icon-only with state tooltips; camera+blur chevron is a Discord-style unified split; **Sair** keeps hangup + label on a red danger button ([020-call-control-icons](specs/020-call-control-icons/)).
- Search-jump highlight (~3 s) covers the full message **group** (avatar + meta + bubbles), not only the hit bubble; scroll still centres the message ([022-search-group-highlight](specs/022-search-group-highlight/)).
- Text-channel message delete control is icon-only trash in soft light red (matching fill + border); tooltip «Apagar»; `aria-label` unchanged; confirm flow unchanged ([026-message-delete-icon](specs/026-message-delete-icon/)).

### Fixed

- Dialog `Portal` now mounts under `.app` and theme is mirrored on `<html>`, so light/dark tokens apply while modals are open ([016](specs/016-plus-create-modals/)).
- Camera blur chevron menu was clipped by Discord-style split `overflow: hidden` (020); menu Sem / Leve / Forte opens again, including stage mode ([023-fix-blur-menu](specs/023-fix-blur-menu/)).
- Dev Vite `[vite] ws proxy error: This socket has been ended by the other party` on voice leave: ordered LiveKit disconnect + leave dedupe; narrow logger filter for that exact benign `/rtc` half-close ([025-ws-disconnect-proxy](specs/025-ws-disconnect-proxy/)).

### Removed

- Settings gear / `SettingsPanel` from the topbar; theme and logout live on the toggle and account menu ([013](specs/013-topbar-scene-ux/)).

## [0.1.1] - 2026-09-04

### Added

- Shell creation via «+»: pinned create control on the server rail; section «+» on **Texto** / **Voz e vídeo** (owner only); type implied by section ([007-shell-create-plus](specs/007-shell-create-plus/)).
- Create-server bootstrap: custody of the initial voice channel key; auto-provisions text (`geral`) + voice (`mesa`) with channel key and default scene.
- Delete-channel guard `last_channel_of_type` (409) so each server keeps at least one text and one voice channel.
- Server **Members** panel on the right, toggled from the channel header (text and voice); reuses `GET /api/servers/{id}/members`; stays open and refreshes on server switch ([008-shell-chrome-members](specs/008-shell-chrome-members/)).
- Text-channel **image/GIF attachments** (up to 10, ≤8 MiB), client-encrypted with the server key; opaque blobs under `ATTACHMENTS_DIR` ([009-chat-media-embeds](specs/009-chat-media-embeds/)).
- Lazy **link unfurl** via `POST /api/unfurl` after decrypt (OG/image/video cards; SSRF guards) ([009](specs/009-chat-media-embeds/)).

### Changed

- Voice channel chrome: single-scene UX — multi-scene list/create/switch hidden; **Editar cena** edits the active scene only. Multi-scene UI deferred to backlog G10.
- Action buttons use pill radius (`999px` / `--radius-pill`) aligned with Protótipo v2 ([008](specs/008-shell-chrome-members/)).
- Text composer uses full pane width (removed artificial `74ch` max-width) ([008](specs/008-shell-chrome-members/)).
- Stage mode collapses the channel column to a strip with «mostrar canais» instead of hiding rail + sidebar entirely; rail stays visible ([008](specs/008-shell-chrome-members/)).
- Text messages may include `attachment_ids`; composer supports media-only and multi-attach preview ([009](specs/009-chat-media-embeds/)).

### Removed

- Textual sidebar buttons «Criar servidor» and «Criar canal».

## [0.1.0] - 2026-09-04

Initial tracked release baseline (features delivered through 006).

### Added

- Self-hosted Mesa chat: servers, text and voice/video channels, invites, LiveKit voice with E2EE.
- Scene/layout composition for voice channels (grid admin, scene APIs).
- Prototype UI parity shell: server rail, Nocturne/Mesa theme, delete server/channel ([006-prototype-ui-parity](specs/006-prototype-ui-parity/)).
- Channel-key custody, Gravar ↔ E2EE off/Religar, optional LiveKit egress ([006](specs/006-prototype-ui-parity/)).
- Speckit feature workflow under `specs/` (001–006).

### Notes

- Earlier spikes and phases: see `specs/001-fase-0-spike/` … `specs/005-fase3-ui-corrections/` and `docs/`.

[Unreleased]: https://github.com/ricardosobral/chat-app/compare/v0.8.1...HEAD
[0.8.1]: https://github.com/ricardosobral/chat-app/compare/v0.8.0.1...v0.8.1
[0.8.0.1]: https://github.com/ricardosobral/chat-app/compare/v0.8.0...v0.8.0.1
[0.8.0]: https://github.com/ricardosobral/chat-app/compare/v0.7.1...v0.8.0
[0.7.1]: https://github.com/ricardosobral/chat-app/compare/v0.7.0...v0.7.1
[0.7.0]: https://github.com/ricardosobral/chat-app/compare/v0.6.0...v0.7.0
[0.6.0]: https://github.com/ricardosobral/chat-app/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/ricardosobral/chat-app/compare/v0.4.1...v0.5.0
[0.4.1]: https://github.com/ricardosobral/chat-app/compare/v0.4.0...v0.4.1
[0.4.0]: https://github.com/ricardosobral/chat-app/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/ricardosobral/chat-app/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/ricardosobral/chat-app/compare/v0.1.1...v0.2.0
[0.1.1]: https://github.com/ricardosobral/chat-app/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/ricardosobral/chat-app/releases/tag/v0.1.0
