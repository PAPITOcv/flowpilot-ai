# FlowPilot AI — plano C2.0 revisto

Estado atual: C2.2a integrada no PR #8; apenas preparação local C2.2b autorizada
para A/B/C, testes e documentação, sem SDK/DB/G1. A secção 12e regista este
estado. Estado histórico: plano C2.0 auditado para o incremento local C2.1. As
secções 1 e 12 conservam a evidência/proposta histórica da C2.0; não descrevem o
estado atual de AGENTS.md ou da árvore de trabalho. As secções 2–11 e 13–14
descrevem o desenho e gates futuros, salvo indicações explícitas da C1/C2.1. A
secção 12b descreve a implementação local C2.1 e 12c as suas pendências de
auditoria. G1–G6 e as decisões seguintes permanecem pendentes; C2.1 não autoriza
SDK/DB ou autenticação. Revisão documental: 2026-10-11. Responde a B1–B3 e
R1–R8.

## 1. Âmbito e evidência inicial

O estado inicial abaixo é histórico da revisão documental C2.0, que autorizou
apenas este documento, sem código, instalações ou alteração a AGENTS.md. A
secção 12b descreve o incremento C2.1 agora autorizado. Codex implementa;
ChatGPT revê a arquitetura; Cursor audita em modo Ask; o utilizador aprova cada
incremento e operações externas.

Verificações executadas nesta revisão:

| Verificação                            | Resultado                                                    |
| -------------------------------------- | ------------------------------------------------------------ |
| Repositório                            | `C:/Users/FORTEZzz/Documents/flowpilot-ai`                   |
| Origin                                 | `https://github.com/ftzGHOSTexe/flowpilot-ai.git`            |
| Branch atual                           | `codex/shopify-auth-spike`                                   |
| HEAD, main local e origin/main local   | `f3a41844de52337ef6f496ad7cbc127bb3063283`                   |
| Árvore inicial e staging               | Limpos                                                       |
| AGENTS.md                              | Igual ao HEAD; nenhuma alteração autorizada nesta tarefa     |
| codex/shopify-spike                    | Preservada em `3d020b0a2313cbb05957b6e830f7ce84808efe43`     |
| codex/foundation                       | Preservada em `6d12cbe5d547f2423b4bf3f36ddda2e8c7574b38`     |
| Dependências npm Shopify, pg e Drizzle | `npm ls` apresentou árvore vazia para os pacotes consultados |
| PostgreSQL do sistema                  | Serviço pré-existente `postgresql-x64-16` em execução        |

A ausência de PostgreSQL instalado não pode ser confirmada: existe esse serviço.
A leitura do gestor de serviços exigiu execução fora do sandbox; não houve
acesso à base de dados, alteração ou arranque de serviços. `psql` e `postgres`
não foram encontrados no PATH consultado. O nome do serviço não comprova a
versão exata do servidor. Não reutilizar esse serviço, contas ou bases
existentes sem autorização específica e identificação de propriedade, versão e
isolamento.

A consulta Git remota da preparação anterior confirmou main no SHA indicado.
Nesta revisão, origin/main é a referência local; não houve fetch nem nova
publicação. A privacidade não foi novamente verificada pela API GitHub.

A C1 contém scaffold React Router, build cliente/servidor e SSR de diagnóstico.
Não contém SDK Shopify, autenticação, sessões persistentes, Drizzle ou RLS. Os
58 testes anteriores e os resultados de CI comunicados são evidência da C1, não
de C2. Não foram novamente executados nesta tarefa documental.

Foram lidos os documentos de arquitetura, segurança, ADR 0004, contratos e o
plano anterior. Algumas referências históricas desses documentos ainda descrevem
template/CI como pendentes; a C1 e a CI já concluídas não validam autenticação.
Atualizações factuais desses outros ficheiros devem integrar um incremento
autorizado; não são aplicadas agora.

## 2. Arquitetura preservada e fronteiras obrigatórias — B3

Preservar um monólito modular com um servidor React Router, npm workspaces,
lockfile único na raiz, TypeScript estrito e contratos de qualidade existentes.
Não adicionar Fastify, Prisma, autenticação independente, IA ou funcionalidades
comerciais. PostgreSQL/Drizzle continuam a proposta de única stack de dados.

Durante o spike, os módulos Shopify podem ficar na aplicação que os compõe, sem
fabricar novos pacotes. Futuras integrações WooCommerce/websites utilizam
interfaces de domínio independentes; tipos Shopify não entram nos contratos
partilhados. A extração de adaptadores para packages/* exige utilidade concreta
e atualização aprovada da ADR, não uma exceção global às fronteiras.

Convenção obrigatória para código sensível: ficheiros `*.server.ts` ou módulos
dentro de `app/.server/`. Uma pasta chamada apenas `server/` não oferece
proteção automática. Rotas React Router permanecem módulos de rota normais;
loaders/actions importam módulos sensíveis e devolvem apenas DTOs aprovados.

Estrutura futura proposta, não criada:

```text
apps/shopify/
  shopify.app.toml
  shopify.web.toml
  drizzle.config.ts
  migrations/
  app/
    shopify.server.ts
    .server/
      identity.ts
      authorization.ts
      db/schema.ts
      db/client.ts
      sessions/storage.ts
      credentials/crypto.ts
      credentials/coordinator.ts
      lifecycle/revocation.ts
      lifecycle/privacy.ts
      logging.ts
    routes/
      app.tsx
      app._index.tsx
      webhooks.app.uninstalled.ts
  tests/
```

Testes B3: configuração real de ESLint e builds reais devem rejeitar imports
diretos, reexports/barrels e imports dinâmicos literais de módulos sensíveis em
componentes, clientLoader/clientAction e entry.client. Cobrir `.server/` e
`*.server.ts`, dependências Node/SDK/DB e aliases de caminhos. Testar o caso
positivo de loader server-only que devolve um DTO seguro, sem falsas proibições.
Inspecionar chunks e sourcemaps cliente com sentinelas sintéticas não
credenciais. Proibir a serialização de Session, JWT, tokens ou configuração
privada em loaders.

O build não protege dados que o servidor serializa deliberadamente. ESLint
também não constitui sandbox e pode falhar perante execução dinâmica indireta.
Referência:
[módulos .server do React Router](https://reactrouter.com/7.18.4/api/framework-conventions/server-modules).
A página consultada é 7.18.4; a execução dos testes deve usar o pin 7.18.2, sem
atualização silenciosa.

## 3. Pins candidatos e compatibilidade

| Componente                                  | Pin                                      | Estado e gate                                                   |
| ------------------------------------------- | ---------------------------------------- | --------------------------------------------------------------- |
| Node                                        | 24.14.1                                  | Base atual; engines não provam compatibilidade integral         |
| TypeScript                                  | 6.0.3                                    | Manter strict e verificar declarações do SDK sem relaxar regras |
| ESLint                                      | 10.12.0                                  | Configuração própria e regras reais, sem copiar ESLint 8        |
| Vite                                        | 7.3.7                                    | Preservar build SSR e compatibilidade transitiva                |
| React e React DOM                           | 18.3.1                                   | Pins atuais; rever peers do SDK                                 |
| react-router e pacotes @react-router usados | 7.18.2                                   | Conferir versões declaradas, resolvidas e runner efetivo        |
| SDK React Router                            | 3.0.2                                    | Candidato, não instalado                                        |
| Shopify CLI                                 | 4.9.3                                    | Candidato, não instalado; adiar até existir necessidade         |
| Admin GraphQL API                           | 2026-10                                  | Documentação e enum consultados; chamadas reais pendentes       |
| Template oficial                            | 48b841a7746e1b08d1e6d8793b1208f3096e41d0 | Origem C1; não recopiá-lo ou substituí-lo                       |

A revisão anterior dos metadados identificou engines Node `>=22` para o SDK e
`>=22.12.0` para a CLI, e peers React/DOM `>=18` e React Router `^7.6.2` no SDK.
Isso não certifica TypeScript 6, ESLint 10 ou o grafo final instalado. Antes de
instalar, reconfirmar metadados, tarball/integridade do lockfile,
proveniência/assinaturas disponíveis, peers, engines e auditoria transitiva. Não
apresentar metadados de integridade como tarball já verificado.

Dependências candidatas, com justificação:

| Pacote                               | Pin candidato | Incremento/necessidade                                            |
| ------------------------------------ | ------------- | ----------------------------------------------------------------- |
| @shopify/shopify-app-react-router    | 3.0.2         | C2.2: integração e caracterização do SDK                          |
| @shopify/shopify-api                 | 15.0.1        | C2.2: declarar diretamente se houver imports diretos de API/tipos |
| @shopify/shopify-app-session-storage | 7.0.1         | Contrato oficial do adaptador                                     |
| drizzle-orm                          | 0.45.4        | C2.3: esquema e consultas PostgreSQL                              |
| pg                                   | 8.23.1        | C2.3: driver JavaScript, sem pg-native                            |
| drizzle-kit                          | 0.31.11       | C2.3: geração de migrações revisáveis                             |
| @types/pg                            | 8.23.1        | C2.3: tipos do driver                                             |
| @shopify/cli                         | 4.9.3         | C2.5b: tooling local quando autorizado                            |

Não instalar Prisma nem peers opcionais desnecessários. Reavaliar
particularmente as transitivas da CLI e do Drizzle Kit. Manter
`npm ci --ignore-scripts` e justificar qualquer exceção antes de a executar. O
override qs deve ser auditado quando entrar no grafo; atualmente a sua
declaração é inerte. Sem enfraquecer o limiar de auditoria para obter sucesso.

Não foram verificados preços nem contratados serviços. Infraestrutura
persistente, hosting, túneis e qualquer custo exigem decisão posterior com
preços atuais.

## 4. Identidade autenticada — B2

Corrige-se a afirmação anterior de que o SDK fixado assegura por si só a
coerência iss/dest. A leitura de `decode-session-token.ts` na API 15.0.1
confirmou:

- Verificação criptográfica por jose, algoritmo HS256 e segredo da aplicação.
- Validação temporal pela biblioteca e tolerância de relógio de 10 segundos.
- Comparação de aud com a API key quando checkAudience permanece true.
- Ausência de comparação explícita entre iss e dest nessa função.

Não desativar checkAudience. Não assumir que a validação temporal garante a
presença e tipo de todas as claims necessárias: a nossa fronteira exige claims
obrigatórias bem formadas e testes de ausência/tipos incorretos.

A aplicação terá uma fronteira adicional antes de qualquer token exchange,
refresh ou seleção de tenant:

1. Verificar o JWT pelo SDK oficial e não apenas descodificar o payload.
2. Exigir exp, nbf, aud, iss, dest e sub com formatos válidos; definir e testar
   a política de relógio, sem rejeitar comportamentos legítimos silenciosamente.
3. Validar dest como origem HTTPS exata de uma loja: sem userinfo, porta
   explícita, query, fragment, caminhos extra, escapes ambíguos ou Unicode.
   Permitir apenas um label DNS de loja válido seguido de `.myshopify.com`.
4. Validar iss como a mesma origem com o caminho `/admin`, sem componentes
   adicionais. Rejeitar hostname contraditório mesmo com assinatura válida.
5. Cruzar claims verificadas com shop/host presentes; estes parâmetros nunca
   substituem a identidade autenticada nem originam destinos de rede
   arbitrários.
6. Após obtenção válida do token, confirmar `shop.id` e `myshopifyDomain`
   através de consulta autenticada. Guardar o ID estável, não utilizar o nome da
   loja.
7. Resolver instalação e tenant só após essa confirmação e autorização do ator.

Document requests sem ID token podem apenas entrar no bootstrap oficial
restrito/App Bridge; não recebem tenant ou dados privados. O gate G1 deve provar
que não existe emissão de credenciais antes da validação adicional. Rejeitar
URLs ambíguas em vez de as tornar seguras por normalização permissiva.

Testes B2 com o SDK real: assinatura errada, alg indevido, token adulterado,
exp/nbf/aud ausentes ou inválidos, iss/dest contraditórios, portas, userinfo,
domínios com sufixo falso, subdomínios extra, shop divergente e loja A com
identificador de tenant B. As rejeições devem ocorrer sem chamada de emissão,
sem persistência e sem JWT em logs/respostas. Payloads assinados com segredo
sintético em testes caracterizam o protocolo, não autenticam uma loja real.

Referência de requisitos:
[ID tokens Shopify](https://shopify.dev/docs/apps/build/authentication-authorization/id-tokens).

## 5. B1 — mapa de operações de credenciais

Foi consultado código oficial, sem o instalar ou executar. Os tags do SDK 3.0.2
e API 15.0.1 resolveram para o commit do monorepo
`9e452e502f87c72d4dd063d3b598b1a34f3a5534`. O mapa abaixo é um inventário
inicial verificável por leitura; não é prova de cobertura de todos os caminhos
em execução. G1 deve completá-lo contra o pacote real instalado, a configuração
escolhida e o grafo de chamadas.

Todos os caminhos abaixo são relativos a
`packages/apps/shopify-app-react-router/src/server/`, salvo indicação contrária.

| Entrada/operação                                                                                              | Caminho e comportamento lido                                                                        | Controlo a demonstrar em G1                                                                 |
| ------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| authenticate.admin                                                                                            | authenticate/admin/authenticate.ts carrega sessão e invoca a estratégia                             | Validar identidade e adquirir exclusão antes de qualquer operação mutável                   |
| Sessão ausente/inativa                                                                                        | authenticate/admin/strategies/token-exchange.ts solicita offline e chama storeSession               | Exclusão cobre leitura, rede e persistência, não apenas storeSession                        |
| useOnlineTokens=true                                                                                          | A mesma estratégia solicita offline antes de online quando a sessão online não é ativa              | Duas pessoas/requests não podem emitir pares offline em paralelo                            |
| Sessão offline próxima da expiração                                                                           | helpers/ensure-offline-token-is-not-expired.ts chama refresh-token.ts e storeSession                | Coordenar o refresh com token exchange da mesma loja                                        |
| unauthenticated.admin(shop)                                                                                   | unauthenticated/admin/factory.ts chama ensureValidOfflineSession                                    | Não exportar helper cru; identidade de job/instalação e exclusão necessárias                |
| authenticate.webhook                                                                                          | authenticate/webhooks/authenticate.ts valida HMAC e depois chama ensureValidOfflineSession          | Não utilizar esse helper para revogação/privacidade dependente de token inválido            |
| unauthenticated.storefront, authenticate.flow, authenticate.public.appProxy e authenticate.fulfillmentService | Pontos adicionais de refresh identificados em R1, ainda não caracterizados em execução              | Incluir em G1, impedir exposição dos helpers crus                                           |
| billing devolvido por authenticate.admin                                                                      | Pode invalidar tokens segundo R1                                                                    | Contexto mínimo do wrapper, sem expor billing/contexto cru                                  |
| API devolve 401                                                                                               | Estratégia chama authenticate/helpers/invalidate-access-token.ts, limpa accessToken e grava Session | Escrita antiga não pode apagar token novo; separar erro de sessão online de revogação total |
| APIs de nível inferior                                                                                        | shopify-api/lib/auth/oauth/token-exchange.ts e refresh-token.ts                                     | Nenhum acesso paralelo fora da fronteira aprovada                                           |
| Hooks afterAuth e clientes devolvidos                                                                         | Podem prolongar a operação ou iniciar chamadas após authenticate.admin terminar                     | Caracterizar chamadas aninhadas, 401 tardio e momento de libertação da exclusão             |
| OAuth legado/custom distribution                                                                              | Estratégias/configurações alternativas podem emitir ou carregar credenciais                         | Inventariar; deixar desativadas e impedir entradas não previstas                            |
| Desinstalação, reinstalação, perda de scopes, rotação de segredo                                              | Invalidação remota e alterações locais de estado                                                    | Revogação domina resultados antigos; reinstalação cria geração distinta                     |

Rastrear também qualquer authenticate/unauthenticated adicional, helper de
registo de webhooks e ponto de emissão descoberto no pacote. Funcionalidades
billing, storefront, scopes mutáveis e background não necessárias ficam
inacessíveis no spike, sem assumir que a sua simples existência é inofensiva.

### Gate G1 — obrigatório em C2.2, antes do coordenador

G1 começa com testes de caracterização do SDK 3.0.2 instalado num incremento
autorizado. Usar SDK real e transporte HTTP controlado com respostas sintéticas,
para observar endpoints, ordem, chamadas de storage e logs. Não substituir a
estratégia interna por uma implementação fictícia. Nenhum teste chama Shopify.

Entregáveis necessários:

1. Inventário de todos os pontos de rede/persistência, configuração/feature
   flags efetiva e rastos de chamada sem segredos, com testes para cada entrada
   exposta.
2. Caracterizar sessão ausente, válida, expirada, próxima de expirar, refresh
   ausente/expirado, dois utilizadores online e chamadas
   admin/background/webhook.
3. Caracterizar afterAuth aninhado, cliente GraphQL usado depois da
   autenticação, 401, redirecionamentos/respostas lançadas e rejeições antes de
   token exchange.
4. Reprodução determinística de operações concorrentes com barreiras no
   transporte; demonstrar por que locking só no storage é insuficiente.
5. Desenho de uma única fronteira pública que englobe todos os efeitos mutáveis,
   incluindo clientes/closures devolvidos, e impeça acesso aos helpers crus.
6. Documentar caminhos internos que não têm hook público de interceção e provar
   se é possível controlá-los envolvendo a operação inteira por APIs suportadas.
7. Revisão ChatGPT/Cursor e aprovação humana da estratégia antes de C2.4.

G1 falha se existir emissão/refresh sem controlo, invalidação tardia não
associável à revisão da credencial, bypass por helper exposto ou dependência de
monkey patch de funções internas. AsyncLocalStorage transporta contexto; não é
mutex. Renovação antecipada não elimina corridas. Uma lease adquirida em
storeSession é demasiado tardia. Ter apenas um processo também não elimina
requests paralelos.

### Coordenação proposta, condicionada a G1

Chave de exclusão: aplicação/ambiente e ID canónico da instalação/loja, não
utilizador. Antes do primeiro registo, usar o domínio estritamente verificado e
garantir uma transição única para o ID estável, sem duas chaves concorrentes.

A operação coordenada deve abranger leitura/revalidação, token exchange ou
refresh, gravação e efeitos posteriores mutáveis. Nenhuma chamada direta a SDK
que possa modificar credenciais fica disponível a rotas/worker/UI. Um wrapper
que liberte o lock antes do uso de um cliente mutável não satisfaz o requisito.

PostgreSQL poderá guardar geração da instalação, revisão de credenciais, estado
ativo/revogado e ownership da operação. CAS e fencing são APIs internas nossas,
não capacidades prometidas pelo SessionStorage. Garantir que storeSession dentro
do SDK recebe contexto verificável da operação ou rejeita a escrita; o método
oficial isolado não fornece a revisão esperada. Provar separadamente escritas de
invalidação de clientes antigos. Não manter transações SQL abertas durante HTTP.

Uma lease expirada não cancela uma chamada HTTP em curso nem impede efeito no
fornecedor. Por isso, após perda de ownership ou resultado de rede incerto, não
libertar automaticamente a loja para nova emissão concorrente. Marcar estado
incerto, bloquear novas operações mutáveis, reconciliar segundo o comportamento
caracterizado e exigir recuperação explícita se não for seguro continuar.
Fencing impede escrita local antiga, não emissão remota antiga.

Aceitação em PostgreSQL real e multiprocesso: exchange/exchange,
exchange/refresh, refresh/refresh, online/offline; nenhuma sobreposição de
emissão para a mesma loja e paralelismo permitido entre lojas. Testar morte do
processo, timeout, falha de commit, resposta perdida, lease vencida com request
ainda vivo, revogação concorrente e reinstalação. Resultados antigos nunca
reativam uma instalação ou sobrescrevem a revisão corrente. Espera limitada e
falha fechada, sem retries cegos. Um 401 online não revoga automaticamente toda
a instalação.

### Alternativas se G1 não permitir controlo seguro

Apresentar nova decisão arquitetural, sem implementar automaticamente:

- Abandonar helpers automáticos específicos e usar APIs públicas de nível
  inferior do SDK, com emissão/refresh exclusivamente no broker controlado.
  Exige assumir explicitamente validação, autorização e tratamento de erros
  antes assegurados por esses helpers, sem reimplementar criptografia JWT.
- Restringir useOnlineTokens/helper paths, apenas se houver alternativa segura
  de autorização do proprietário; remover online tokens não resolve, por si só,
  concorrência offline e não pode eliminar permissões de utilizador.
- Avaliar outra versão oficial ou extensão upstream com hooks suportados,
  exigindo novos pins, auditoria e repetição de testes.

Se nenhuma alternativa for aceitável, C2.4 e instalação real ficam bloqueadas.
Um actor/worker serial por loja só será alternativa se todas as operações e a
recuperação de falhas realmente passarem por ele; não acrescentar essa
infraestrutura sem necessidade demonstrada e aprovação.

## 6. Sessões, cifragem e logging

O SessionStorage terá os cinco métodos oficiais: storeSession, loadSession,
deleteSession, deleteSessions e findSessionsByShop. Mapear todos os campos
necessários à reconstrução de Session, datas, scopes, isOnline, accessToken,
refreshToken, refreshTokenExpires e onlineAccessInfo. Não inventar CAS no
contrato.

Separar credenciais da aplicação (fora de DB/Git), registo privado de
instalações, sessões cifradas e dados comerciais futuros. Instalações têm
geração, estado, ID Shopify estável e associação interna ao tenant. Roles
runtime não são owners nem migration roles; bootstrap não concede leitura global
de dados comerciais.

Tokens offline expirantes exigem flag explícita. Ler prazos da resposta; não
fixar durações no código. Uma sessão com access token expirado pode ser
necessária para refresh: não apagá-la ou ocultá-la indiscriminadamente em
loadSession. Refresh token expirado/revogado exige novo fluxo autenticado; nunca
inventar uma sessão ativa. Online logout e revogação da instalação são estados
distintos. Referência:
[access tokens](https://shopify.dev/docs/apps/build/authentication-authorization/access-tokens).

Cifragem proposta: AES-256-GCM por node:crypto, chave de 32 bytes, nonce novo de
12 bytes por cifragem, tag autenticada e key ID versionado. Proposta R7: UUID
interno imutável da instalação criado no registo provisório como âncora da AAD,
sem usar domínio mutável ou a transição para shop ID. AAD serializada sem
ambiguidade inclui versão do formato, ambiente/app, UUID da instalação, geração,
ID da sessão e finalidade do campo. Alterar qualquer associação invalida a
decifragem. Usar chaves distintas por ambiente e finalidade: cifragem não
reutiliza client secret Shopify ou chave de assinatura. Access/refresh podem
formar um envelope atómico de credenciais; não reutilizar a mesma chave para
finalidades futuras sem derivação/revisão explícita. Nenhuma chave vive na base
de dados ou Git.

Rotação: chave nova escreve, conjunto restrito de chaves antigas lê, recifragem
controlada e retirada só após validar registos e política de backups. Perda da
chave não tem recuperação criptográfica: recuperar de cópia segura autorizada ou
revogar/reautorizar a instalação. Backups de DB e chaves ficam separados;
restauro deve reaplicar tombstones de revogação/eliminação antes de servir
pedidos. Gestão concreta local/produção, responsável e procedimento de
recuperação são decisões pendentes, não garantias já implementadas.

Há evidência concreta de exposição potencial no código fixado: debug em
authenticate/admin/authenticate.ts inclui sessionToken/payload e a mensagem de
InvalidJwtError em decode-session-token.ts inclui o token original. Não registar
error.message, cause, stack, contexto ou Response do SDK sem filtragem.

Proposta de logging: warning/error por omissão; debug SDK desativado inclusive
com credenciais de desenvolvimento. Logger customizado usa allowlist de códigos,
estado HTTP e correlation ID nosso, rejeitando mensagens/contextos livres.
Respostas de erro genéricas, sem stack, URL com query ou body upstream. Redação
complementar de Authorization, cookies, JWT, access/refresh tokens e DB URLs,
sem confiar só em regex. Rever console direto, logger do servidor e telemetry;
não assumir que a configuração SDK cobre todos esses canais.

Testes capturam stdout/stderr/logger/resposta HTTP nos sucessos e erros com
sentinelas sintéticas e comprovam ausência das credenciais completas. Logs
sintéticos não ficam na raiz nem em snapshots versionados. Falha bloqueia G1 e
qualquer exposição externa.

## 7. Autorização, tenant e ciclo de instalação

Propostas de produto, não decisões já aprovadas: distribuição pública para SaaS
multi-loja; apps distintas dev/produção; acesso inicial apenas proprietário; uma
loja por tenant inicialmente; ID estável Shopify como identidade principal. Se
staff for permitido, definir permissões de aplicação e associated_user_scope,
sem utilizar token offline para ultrapassar limitações do utilizador.

Proposta de momento de criação do tenant: após autenticação, confirmação da loja
e autorização do proprietário, numa transação idempotente com unicidade
plataforma/ID externo e instalação/app. Bootstrap anterior cria apenas registo
provisório restrito, sem tenant ativo ou acesso comercial. Corridas de
instalação não criam tenants duplicados. Associação a tenants existentes exige
política explícita; não confiar em IDs de tenant enviados pelo cliente.

RLS e protected binding permanecem design pendente. Antes de acesso a dados
comerciais, exigir ENABLE/FORCE RLS, roles sem BYPASSRLS, resolução estreita e
testes de pool reutilizado/tenant trocado. C2 testa separação do registo de
instalações/sessões e autorização das rotas, sem declarar que RLS está feito.

Revogação mínima deve preceder instalação real. Validar HMAC sobre raw body pela
API oficial de webhooks, sem depender de authenticate.webhook/refresh/Admin API.
Validar método, limite do corpo, schema e correspondência do shop ID assinado
com o registo conhecido. Header de shop/topic e timestamp não são prova isolada
de identidade ou geração: o HMAC do corpo não vincula todos os headers.

Deduplicar de forma durável usando contexto validado e hash do payload; webhook
ID sozinho não é controlo suficiente contra replays com headers alterados. Não
aplicar efeitos destrutivos a uma reinstalação apenas com timestamp/header.
Evento sem associação inequívoca à geração entra em quarentena, bloqueia os
efeitos ambíguos e exige reconciliação/reautenticação, sem reativar credenciais
antigas ou apagar indiscriminadamente a instalação nova. Política de recuperação
concreta deve ser revista em C2.5a/C2.6.

Revogar atomicamente a geração e apagar as credenciais que já não são
necessárias; reter só tombstone/metadados mínimos com prazo aprovado. Uma
chamada de rede já enviada não é desfeita, mas o resultado é recusado e não é
entregue à UI. Jobs futuros devem validar geração no início e na gravação.

Privacidade: preparar customers/data_request, customers/redact e shop/redact,
sem dependência de token ativo, com receção durável antes de confirmação e
tratamento idempotente. Definir retenção, dados online mínimos, eliminação e
restauro de backups antes de qualquer piloto. Não apresentar ausência de dados
comerciais como implementação automática de conformidade.

## 8. Configuração Shopify e operações externas

Configuração futura em apps/shopify: shopify.app.toml para app, embedded, URLs,
redirects, scopes e subscriptions; shopify.web.toml para comandos reais e papel
backend do único servidor. CLI executada nesse diretório ou com path explícito;
validar monorepo e runners, sem segundo lockfile ou migrações Prisma.

Instalação gerida e App Bridge são a proposta embedded. Utilizar AppProvider,
headers/error boundaries oficiais e token exchange; nunca simular autenticação
com cookies de diagnóstico. Tokens de API ficam no servidor. URL/client ID são
configuração, client secret nunca entra nos TOML versionados. Avaliar CSP e
frame-ancestors específicas da loja, redirects e HMR host allowlist.

Antes do primeiro túnel remover Node exato e header diagnóstico C1, validar
erros HTTP sem informação interna e limites dos endpoints. A primeira página
embedded apenas mostra identidade validada/estado da ligação; não criar
produtos, mutar encomendas ou conceder scopes de escrita.

| Operação        | Consequência e aprovação necessária                                                                       |
| --------------- | --------------------------------------------------------------------------------------------------------- |
| app dev         | Pode fazer login, criar túnel, expor servidor e aplicar preview na dev store; não é operação apenas local |
| app config link | Obtém configuração, pode criar/sobrescrever TOML e o fluxo pode criar app; exigir app/destino explícitos  |
| app deploy      | Cria versão remota e publica config/extensões; --no-release também escreve; não aloja o servidor web      |

Não executar esses comandos nesta tarefa. C2.5b exige autorização separada para
conta, aplicação, loja, credenciais, acesso HTTPS e alterações do preview. Dev
preview não autoriza deploy de produção. Não presumir que --use-localhost é
inofensivo: certificados/instalação de ferramentas também precisam de revisão.

Pré-requisitos externos: conta com permissões de desenvolvimento na organização,
app de desenvolvimento, dev store e permissão para instalar. Usar dados
sintéticos. Duas lojas aprovadas serão necessárias para teste cruzado real.
Nenhuma conta/loja/recurso foi criado agora. Scopes mínimos são pendentes:
começar pela query shop de identidade e demonstrar requisitos; qualquer scope
adicional deve ser justificado e aprovado antes de pedir consentimento.

Futuras extensões Liquid/JavaScript sem package.json continuam unidades de
assets inventariadas, sem scripts fictícios TS. Discovery por
extension_directories, Liquid/schema checks e packaging CLI são gates
posteriores, fora da autenticação.

## 9. Ordem revista e critérios por incremento

Todos os ficheiros indicados são propostas. Cada incremento exige autorização
própria e revisão; concluir um não autoriza o seguinte. Atualizações factuais de
docs/architecture.md, docs/dependencies.md, docs/changes.md, ADR e security
serão feitas apenas dentro do incremento então autorizado.

### C2.1 — higiene, segurança e contratos de compatibilidade

- Ficheiros: diagnóstico/servidor C1, scripts de pins/contratos, testes
  C1/tooling e documentação de requisitos. AGENTS só com autorização específica.
- Sem SDK, Drizzle, DB ou operações Shopify; sem implementação de autenticação.
- Remover Node exato/header, rever respostas de erro e cleanup seguro de
  fixtures.
- Testar todos os pacotes React Router usados e runners sem divergência.
- Reforçar convenções .server com testes positivos/negativos reais.
- Aceitação G0: 58 testes anteriores preservados sem skips, novos testes reais,
  verify/audit/scanner/build/SSR e diff check; Ubuntu e Windows antes de
  integrar.

### C2.2 — SDK local, caracterização e G1

- Ficheiros: shopify.server.ts/.server de composição local, testes de protocolo,
  logging, mapa de caminhos e ADR de coordenação; manifests/lock justificados.
- Instalar somente candidatos aprovados; sem PostgreSQL ou loja real.
- Transportes controlados e storage em memória podem caracterizar o SDK, não
  provar autenticação real, segurança PostgreSQL ou coordenação distribuída.
- Aceitação: B2, logging e B3 executáveis com SDK fixado; entregar os sete
  requisitos de G1. Não implementar o coordenador ou expor helper automático.

### C2.3 — PostgreSQL, Drizzle e SessionStorage

- Ficheiros: .server/db, .server/sessions, .server/credentials/crypto,
  drizzle.config.ts, migrações SQL e testes DB.
- Exige aprovação do provisionamento e das dependências; não reutilizar o
  PostgreSQL pré-existente silenciosamente.
- R6: rever resultado e decisão G1 antes de fixar o esquema definitivo. APIs de
  nível inferior podem alterar sessões/gerações/revisões. Antes dessa decisão,
  permitir apenas estrutura mínima reversível especificamente aprovada.
- Aceitação G2: DB real descartável, contrato completo, round-trip de datas/
  refresh, cifragem/adulteração/AAD/rotação, transações e roles de privilégio
  mínimo.
- Load de expiradas funciona conforme contrato; exclusão e rollback comprovados.
  Não alegar que o adaptador isolado resolve concorrência do SDK ou RLS
  comercial.

### C2.4 — coordenação de credenciais e concorrência

- Ficheiros: .server/credentials/coordinator e ajustes internos aprovados de
  storage/composição; testes multiprocesso com DB e transporte controlado.
- Pré-condições: G1 aprovado, G2 aprovado e decisão explícita sobre a
  arquitetura de controlo. Falhar fechado se a composição suportada não
  satisfizer G1.
- Aceitação G3: todas as corridas/falhas da secção 5, isolamento entre lojas,
  nenhuma credencial antiga reativa e nenhuma sobreposição remota desconhecida
  admitida como sucesso. Sem refresh concorrente fora do broker.

### C2.5a — revogação mínima e validação de desinstalação

- Ficheiros: route webhook uninstalled, .server/lifecycle/revocation e testes.
- Sem loja real: SDK HMAC real com payloads sintéticos, DB real e simulação
  controlada do protocolo de rede.
- Aceitação G4: invalid HMAC sem efeitos, idempotência, evento ambíguo sem
  eliminação indiscriminada, revogação durante refresh e ausência de dependência
  de token offline válido. Provar que uma escrita antiga não ressuscita sessão.

### C2.5b — instalação numa loja de desenvolvimento real

- Ficheiros: TOML, composição/rotas embedded mínimas e roteiro de teste opt-in.
- Gate G5: G0–G4 aprovados; autorização explícita para
  recursos/credenciais/túnel e confirmação de permissões. Sem deploy implícito.
- Aceitação real: instalação e consentimento, ID token/token exchange, shop ID,
  proprietário permitido, staff bloqueado conforme decisão, navegação iframe,
  persistência após reinício e desinstalação com subscription realmente
  instalada.
- CLI-triggered webhook não prova subscription real. Não forçar relógio do
  sistema para testar expirations; distinguir testes acelerados locais do ciclo
  real.

### C2.6 — privacidade, reinstalação, duas lojas e revisão final

- Ficheiros: privacy handlers, ajustes lifecycle, testes e documentação
  operacional.
- Aceitação G6: tópicos de privacidade validados, eliminação/retention
  aprovadas, reinstalação com geração nova, replay antigo, revogação remota,
  recovery e testes reais entre duas lojas. Identificar eventos que não podem
  ser gerados pela Shopify no ensaio e não os declarar comprovados com um POST
  sintético.
- Revisão final ChatGPT/Cursor antes de integração; produção requer aprovação
  adicional e revisão humana especializada de segurança antes do piloto.

A mudança principal de ordem é revogação mínima antes da primeira instalação
real. G1 antecede o coordenador para evitar construir uma garantia impossível
sobre helpers internos. C2.3 prepara o armazenamento; C2.4 integra concorrência.
C2.6 completa privacidade e reinstalação antes do piloto, sem dados reais de
clientes no ensaio anterior.

## 10. Validação Windows/Linux e níveis de evidência

| Evidência                             | O que permite concluir                                       | O que não permite concluir                                  |
| ------------------------------------- | ------------------------------------------------------------ | ----------------------------------------------------------- |
| Leitura de fonte/metadados            | Caminhos/pins/engines publicados                             | Compatibilidade ou ausência de bypass em execução           |
| SDK instalado + transporte controlado | Comportamento do SDK nos casos caracterizados                | Loja/autorização real ou DB segura                          |
| PostgreSQL real + múltiplos processos | Persistência, roles, CAS e concorrência local                | Efeitos remotos Shopify ou RLS não implementado             |
| Loja Shopify real                     | Instalação, identidade, permissions e subscriptions testadas | Conformidade completa/produção ou todas as falhas possíveis |

Verificações por incremento: npm ci --ignore-scripts quando viável em clone
limpo, typegen, strict typecheck, lint, formatting, descoberta de testes, build
novo com outputs completos, smoke HTTP SSR, secret scanner, npm run verify, npm
run audit e git diff --check. Sem sucesso fictício, mocks de build, skips
obrigatórios ou relaxamento global. Respeitar caminhos canónicos e cleanup
limitado à fixture.

Ubuntu e Windows devem passar os checks aplicáveis. C2.3/C2.4 exigem PostgreSQL
real em ambos os ambientes; primeiro aprovar versão exata e provisionamento.
Proposta: service container efémero no runner Linux; no Windows, servidor local
de testes de origem/versionamento verificados ou alternativa suportada aprovada.
Não presumir Docker disponível ou serviço partilhado seguro. Não usar
silenciosamente PostgreSQL do sistema. Ausência de DB bloqueia o check, não gera
skip.

Credenciais Shopify reais não entram na CI ordinária de PR. Ensaios remotos são
opt-in, separados e autorizados; CI normal usa dados sintéticos e não provisiona
recursos persistentes/cloud. Resultados registados por SHA/versão/OS, com
aprovações de push/PR separadas das autorizações de implementação local.

## 11. Decisões aprováveis e hipóteses pendentes

Aprováveis agora como desenho, sem implementação: sequência/gates, convenção
.server, validação adicional iss/dest, logging seguro, SessionStorage cifrado e
necessidade de revogação antes de exposição externa.

Propostas de produto/operacionais que exigem decisão explícita:

- Distribuição pública SaaS multi-loja e apps distintas dev/produção.
- Proprietário apenas no primeiro slice ou permissões também para staff.
- Identificador estável, unicidade de instalações e momento de criação do
  tenant.
- Scopes exatos e configuração da instalação gerida.
- PostgreSQL local/CI: versão, recursos, roles e isolamento; destino do serviço
  local existente e autorização para eventual utilização.
- Responsável pelas chaves, armazenamento, backup, rotação, perda e recuperação.
- Finalização dos pins e, se G1 falhar, eventual abandono de helpers
  automáticos.

Dependem do SDK instalado: interceção dos caminhos internos, contexto de writes,
401 tardio, logs/redirecionamentos e compatibilidade Node/TS/ESLint/framework.
Dependem de DB real: atomicidade, fencing, crash recovery, roles, isolation e
serialização multi-processo. Dependem de loja real: conta/permissões, managed
installation, tokens emitidos pela Shopify, scopes, iframe e subscriptions.

Riscos residuais: comprometimento do runtime/chave; JWT bearer replay até
expirar; comportamento remoto após resposta perdida; webhook sem geração
inequívoca; alterações futuras do SDK/API; CDN App Bridge e browser; provisão
Windows DB; RLS e dados comerciais ainda não implementados. Não prometer
eliminação desses riscos com lint, cifragem ou testes finitos.

## 12. Proposta histórica C2.0 para AGENTS.md

Quando C2.1 for especificamente autorizada, propor este conteúdo para o âmbito:

> A Fase 2 autoriza exclusivamente C2.1: higiene do diagnóstico C1, revisão de
> erros HTTP, contratos de compatibilidade React Router e testes de fronteiras
> servidor/browser. Trabalhar em codex/shopify-auth-spike e preservar
> codex/shopify-spike, codex/foundation e main. Não instalar SDK/CLI Shopify,
> PostgreSQL ou Drizzle, nem implementar autenticação, sessões, coordenação de
> credenciais, webhooks ou os incrementos C2.2–C2.6. Não criar contas/lojas,
> iniciar login, config link, túneis ou operações remotas. Push, commits, PR,
> merge, deploy, serviços e recursos externos requerem autorização específica.
> Qualquer alteração futura ao próprio AGENTS.md continua a exigir autorização
> específica. A autorização de desenvolvimento não é aprovação para produção.

No mesmo pedido, propor atualização da referência de branch e das frases de
tooling que ainda descrevem o marco C1, preservando todas as regras aprovadas.
Na revisão documental C2.0, este texto era proposta e nenhuma mudança foi feita
em AGENTS.md. A atualização mínima foi posteriormente autorizada e aplicada em
C2.1 (secção 12b). B-1 não autoriza nem aplica novas alterações a esse ficheiro.

## 12a. Riscos R1–R8 da auditoria — todos pendentes

Numeração e conteúdo fornecidos pelo Cursor e pelo utilizador. Documentar um
risco não o resolve. Nenhum SDK, token, sessão ou coordenador é implementado em
C2.1. Cada decisão abaixo permanece sujeita ao gate futuro apropriado.

| Risco                                      | Conteúdo e condição de encerramento                                                                                                                                                                                                                           | Incremento/gate    |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| R1 — Mapa de G1 incompleto                 | Incluir unauthenticated.storefront, authenticate.flow, authenticate.public.appProxy, authenticate.fulfillmentService e invalidação por billing. Wrapper deve devolver contexto mínimo, sem contexto cru SDK. Encerrar só após caracterizar todos os caminhos. | C2.2/G1            |
| R2 — G1 sem matriz de resultados esperados | Matriz cenário → resultado com contagens de pedidos, limites numéricos de espera e estado final. G3 também precisa de tempos concretos, não apenas “espera limitada”. Rever antes do coordenador.                                                             | C2.2/G1 e C2.4/G3  |
| R3 — Transporte controlado não demonstrado | Provar observação do SDK real. Distinguir interceção isolada/restaurada do transporte fetch de teste de monkey patches aos internos do SDK. Se inviável, rever estratégia.                                                                                    | C2.2/G1            |
| R4 — Paridade do token validado            | Provar que o token adicionalmente validado é o consumido pelo SDK. Testar Authorization versus id_token contraditórios. Decidir instância API de validação, pois shopifyApp não a expõe, sem duplicar incoerentemente configuração.                           | C2.2/G1            |
| R5 — Falha de decifragem                   | undefined pode provocar exchange/DoS; exceção também precisa de tratamento. Proposta: erro tipado e emissão bloqueada enquanto estado incerto; corrupção não equivale a sessão ausente. Aprovar com coordenador e testar DB real.                             | C2.3/G2 e C2.4/G3  |
| R6 — Esquema depende de G1                 | Rever G1 antes de fixar sessões/gerações/revisões; APIs inferiores podem alterar esquema. Antes disso, apenas estrutura mínima reversível aprovada.                                                                                                           | C2.2/G1 → C2.3/G2  |
| R7 — AAD e transição de identidade         | Propor UUID interno imutável criado no registo provisório, sem domínio/shop ID mutável como âncora. Provar decifragem na transição e regras de geração na reinstalação.                                                                                       | C2.3/G2 e C2.6/G6  |
| R8 — Proprietário da loja                  | Definir origem autenticada da condição de proprietário e efeitos de sessões online/permissões na emissão offline. Validar semântica em loja real; token offline não prova autoridade do utilizador.                                                           | C2.2/G1 e C2.5b/G5 |

R2 exige cenários exchange/exchange, exchange/refresh, refresh/refresh, 401
tardio, timeout, lease perdida e revogação/reinstalação. A matriz deve definir
processos, pedidos, máximo de operações remotas simultâneas, deadlines de
aquisição/HTTP/ recuperação e revisão/geração final. Valores concretos exigem
revisão futura.

R4: proposta futura de fonte canónica única e rejeição de fontes contraditórias.
Testar também igualdade/duplicação; duas análises não podem selecionar tokens
diferentes. A instância API partirá de configuração privada única validada, mas
o mecanismo de composição depende de caracterização e não está implementado.

## 12b. Progresso C2.1

As verificações iniciais deste documento são históricas da C2.0. A autorização
específica C2.1 permite agora alterações locais de higiene e a atualização
mínima de AGENTS.md. C1 e a correção Windows foram integradas no PR #6, merge
f3a41844de52337ef6f496ad7cbc127bb3063283. Quality Ubuntu/Windows e Dependency
audit passaram, conforme confirmação do utilizador. CI da C2.1 exige publicação
futura autorizada e não foi executada nesta tarefa local.

C2.1 remove metadados públicos, reforça os quatro pins e a convenção .server,
com testes/build/SSR locais. Apenas config.server.* ou app/.server/config.*
podem ler diretamente process.env/import.meta.env no código da aplicação. Testes
têm contexto próprio. A regra cobre formas diretas/selecionadas, não aliases
arbitrários, reflexão, closures ou dependências. Rever sempre bundles e DTOs;
configuração server-only não deve serializar o ambiente inteiro. Nenhuma
configuração de credenciais Shopify foi implementada.

qs está ausente da árvore e lockfile. A remoção do override inerte é proposta em
dependencies.md; manifests não são alterados nesta etapa. G1–G6, distribuição,
staff, scopes, PostgreSQL e gestão de chaves continuam pendentes.

## 12c. Auditoria C2.1: B-1 e riscos N1–N8

B-1 substitui a deteção por nomes de funções por strings literais privadas não
secretas. O teste minifica JavaScript realmente compilado (cliente e servidor),
confirma a presença no servidor e a ausência em todos os chunks JavaScript
cliente, dados devolvidos pelo loader e corpo/cabeçalhos HTTP SSR. Um controlo
positivo de fuga insere a string num chunk cliente compilado e prova a deteção
após minificação; a alteração artificial é restaurada em finally. O caso
positivo `.server` devolve apenas `safe-public-label`. Isto prova esses casos,
não ausência geral de segredos nem isolamento completo de execução dinâmica.

Os riscos N são da auditoria C2.1 e não substituem R1–R8 da C2.0. Permanecem
pendentes; documentá-los ou corrigir B-1 não constitui encerramento.

| Risco                                                | Estado / gate obrigatório                                                                                                                                                                                  |
| ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| N1 — Isenção de process.env demasiado abrangente     | Pendente; reavaliar antes de instalar SDK Shopify ou pg.                                                                                                                                                   |
| N2 — Aliases e acesso indireto ao ambiente           | Pendente; análise estática limitada, exige revisão dos acessos e testes adicionais no incremento aprovado.                                                                                                 |
| N3 — Dependências sensíveis em módulos de rota       | Pendente; reavaliar antes de instalar SDK Shopify ou pg.                                                                                                                                                   |
| N4 — Diferenças de nomes/caminhos, incluindo Windows | Pendente; rever casos e validar CI Ubuntu/Windows antes da integração.                                                                                                                                     |
| N5 — Serialização de dados sensíveis em loaders      | Pendente; as sentinelas testadas não validam DTOs futuros. Rever cada loader antes de exposição externa.                                                                                                   |
| N6 — Divulgação de informação em respostas 404       | Os testes HTTP verificam o código de estado, mas não todo o conteúdo das respostas; dados de erro podem refletir a rota solicitada. Pendente uma verificação específica de divulgação de informação.       |
| N7 — Formatação e manutenção documental              | A formatação de security.md foi corrigida e as referências históricas do plano foram clarificadas. A documentação histórica exige manutenção contínua; o risco inteiro não está automaticamente resolvido. |
| N8 — Nomenclatura C1 no HTML e ErrorBoundary         | O título HTML e o ErrorBoundary ainda mencionam C1. Pendente de atualização de nomenclatura, sem impacto de segurança identificado.                                                                        |

## 12d. Preparação local C2.2a — N1/N3 (histórico)

C2.1 foi integrada por merge commit 96c2d86cdfeed5eeb3fbd4dcaaffc515031638ab no
PR #7; Quality pós-merge Ubuntu/Windows passou com 63 testes em cada sistema. A
evidência C2.1 da secção 12b é histórica. Main foi sincronizada por fast-forward
e a branch local codex/shopify-sdk-preflight criada nesse merge, preservando as
três branches anteriores. Só N1/N3, testes e documentação estão autorizados. Não
instalar SDK/CLI, PostgreSQL/pg/Drizzle, não iniciar G1, autenticação, sessões,
webhooks, coordenador ou os restantes trabalhos C2.2–C2.6.

N1: comparar o caminho com a raiz do workspace. Apenas
`app/config.server.{ts,mts,cts,js,mjs,cjs}` e
`app/.server/config.{ts,mts,cts,js,mjs,cjs}` recebem a isenção. Nomes
semelhantes em rotas, fragmentos app aninhados e outras localizações são
rejeitados. Testes exercitam a configuração real ESLint e classificação lexical
Windows/Linux. Tooling da raiz continua permitido; Vite da aplicação mantém
imports legítimos mas não recebe uma nova isenção de ambiente.

N3: Node, pg, Drizzle, Shopify API, raiz/subpaths não-browser do SDK React
Router e workspaces de domínio/adaptador entram na aplicação através de módulos
dedicados `.server`. A entrada SDK `/react` é browser-eligible se declarada;
subpaths restantes, incluindo `/adapters/node`, são tratados conservadoramente.
Imports diretos/reexports/dinâmicos em módulos de rota normais ou partilhados
são rejeitados pelo lint. Não se tenta inferir data flow completo por AST.
Loaders/actions podem importar wrappers privados; React Router elimina o código
exclusivo dessas exports do grafo cliente e rejeita usos em componentes,
clientLoader/clientAction e reexports cliente. Helpers `.server` podem viver na
pasta de rotas, mas entradas registadas de rota não devem usar esse marcador.

Foram estudados o plugin instalado 7.18.2 (`react-router:dot-server` e remoção
de exports loader/action/middleware/headers) e documentação oficial de
[módulos server](https://reactrouter.com/api/framework-conventions/server-modules)
e [code splitting](https://reactrouter.com/explanation/code-splitting), cuja
versão latest é diferente. Os testes e pins continuam exclusivamente em 7.18.2.
O novo ensaio real usa node:crypto sem rede/credenciais/DB, loaders/actions via
barrel privado, builds negativos, minificação de JavaScript compilado, inspeção
de todos os chunks cliente e smoke HTTP SSR. Testes de declarações dos providers
não instalados são apenas análise estática, não validação do SDK.

N1/N3: correções locais sujeitas à auditoria Cursor e CI autorizada; a revisão
antes de instalar SDK/pg continua obrigatória. Não dar como resolvidos N2/N4–N8,
R1–R8 ou G1–G6. Aliases, reflexão, symlinks, serialização futura e grafo de
dependências de providers reais exigem revisão posterior. Não há garantia de
sandbox ou controlo de toda a execução dinâmica. CI C2.2a não executada.

qs permanece ausente e o override é inerte. Propõe-se removê-lo numa alteração
de manifest especificamente aprovada antes da instalação SDK, comparando o
lockfile, auditando transitivas e repetindo instalação limpa. Não foi removido.

## 12e. C2.2b — fecho local A/B/C, sujeito a auditoria

Na auditoria, os cenários normais A/B/C passaram, mas B1/B2 bloquearam a
aprovação: os nove imports relativos reportados eram aceites pelo ESLint real. A
correção local compara destinos protegidos sem distinguir capitalização, sem
alterar a identidade física ou as isenções dos módulos de origem. Remove sufixos
query/fragment antes de resolver caminhos relativos React Router, segundo a
semântica confirmada pelo Vite instalado numa fixture isolada. Regressões que
falharam com a regra anterior passaram após a correção, incluindo imports
sem/com extensão, dinâmicos literais, reexports, require e combinações de ?/#,
com casos positivos preservados. B1/B2 aguardam segunda auditoria Cursor e CI
autorizada; não se afirma equivalência de nomes físicos em Linux.
import.meta.glob, resolução indireta e symlinks continuam fora destas provas.

C2.2a foi integrada no PR #8, merge 3ebd0c3d9af938072a6c8570e5986d22328d0a73.
Quality pós-merge passou Ubuntu/Windows com 67 testes por sistema. Main foi
sincronizada apenas por fast-forward e codex/shopify-boundary-closure criada
nesse SHA, preservando todas as branches anteriores. Só A/B/C, testes associados
e documentação estão autorizados; não há instalação, G1, autenticação, sessões,
PostgreSQL ou SDK.

Reprodução anterior à correção: a configuração real não emitia diagnóstico de
fronteira para node:crypto/process.env numa rota app.test, node:crypto num
lib/db, nem postgres declarado numa rota mista. As novas regressões falharam
nesses três casos antes da alteração e depois verificam a rejeição.

- A: nomes test/spec não concedem isenção em código executável da aplicação. A
  isenção reside apenas em tests/; imports de runtime para esse diretório são
  proibidos. Testes TSX reais cobrem app.test, app.spec e rotas aninhadas; lint
  cobre componentes, shared e imports dinâmicos. flatRoutes prova que esses
  nomes podem mesmo ser rotas. A descoberta e os testes anteriores não são
  desativados.
- B: código de todo o workspace recebe restrições de runtime por defeito,
  incluindo lib/, server/, src/, App/ e APP/. Tooling é identificado por
  caminhos exatos, com imports próprios e sem nova isenção de ambiente. A rota
  pode importar ../../lib/db, mas o módulo exterior é também validado. Wrappers
  .server exteriores funcionam; a pasta server/ por si só não recebe confiança.
  Builds negativos exercitam componentes/clientLoader/clientAction, caminhos
  relativos e barrels; o positivo usa Node crypto, loader/action, minificação e
  HTTP SSR. Não existem aliases aprovados no scaffold: aliases desconhecidos são
  rejeitados, sem afirmar resolução completa ou proteção geral contra symlinks.
- C: uma lista de negação deixa passar providers novos. Foi escolhida uma
  allowlist de entradas externas exatas para módulos mistos, preservando React,
  React DOM cliente, React Router e a entrada SDK /react proposta anteriormente.
  Declarar um provider não o aprova para browser. A lista conhecida de servidor
  melhora diagnósticos; providers desconhecidos também exigem .server. Manifests
  sintéticos cobrem pg-native, postgres, pg-boss, Neon, Admin API client,
  OpenAI, candidatos C2 e um provider desconhecido, sem instalar ou validar SDKs
  reais.

O controlo real confirma strings privadas após minificação no servidor, ausência
em chunks cliente e nos dados/HTTP testados, SSR funcional e preservação de B-1.
As actions compiladas são chamadas diretamente nos testes; não se afirma um
teste POST HTTP dessas actions. A configuração real ESLint é usada também com
TSX e project service; fixtures ficam isoladas e a limpeza permanece limitada.

A/B/C têm correções locais testadas, ainda sujeitas à auditoria Cursor e CI
autorizada. Não constituem autorização de instalação SDK/pg nem G1. N2, N4–N8,
R1–R8 e G1–G6 continuam pendentes. Allowlist não é análise de código de
dependências nem sandbox; entradas novas, plugins, exportações públicas de
workspaces, serialização, resolução indireta e alterações da estrutura exigem
revisão. A validação lexical Windows/Linux não substitui CI Linux desta etapa.
qs e todos os manifests/lockfile/pins permanecem inalterados.

## 13. Rastreabilidade da revisão

| Problema                                            | Decisão corrigida                                                             | Teste/gate                                     | Incremento  |
| --------------------------------------------------- | ----------------------------------------------------------------------------- | ---------------------------------------------- | ----------- |
| B1: rede anterior a storeSession e helpers internos | Inventário completo; exclusão envolve operação; alternativas exigem aprovação | Caracterização G1, concorrência/uncertainty G3 | C2.2 e C2.4 |
| B2: SDK não compara iss/dest                        | Verificação SDK + validação adicional antes de efeitos                        | Claims contraditórias sem rede/storage/logs    | C2.2        |
| B3: pasta server sem proteção automática            | *.server.ts/.server e DTOs seguros                                            | ESLint real + build negativo/positivo + bundle | C2.1/C2.2   |
| JWT em logs/erros                                   | Allowlist de logs, sem mensagens livres/stack/token                           | Captura stdout/stderr/HTTP                     | C2.1/C2.2   |
| Sessões/crypto                                      | AEAD/AAD/chaves por finalidade, expiradas recuperáveis                        | Contrato e DB real G2                          | C2.3        |
| Revogação/desinstalação                             | HMAC sem token ativo; geração domina writes                                   | G4 antes da loja real                          | C2.5a       |
| Tenant/RLS                                          | Bootstrap restrito; identidade antes do tenant; RLS pendente                  | Cross-store G6 e gate comercial futuro         | C2.5b/C2.6  |

## 14. Fontes e limites da investigação

Fontes oficiais de comportamento consultadas em 2026-10-11; páginas latest são
mutáveis. A fonte fixada deve prevalecer na caracterização da versão escolhida:

- [SDK React Router](https://shopify.dev/docs/api/shopify-app-react-router/latest).
- [Autenticação CLI e configuração dos tokens](https://shopify.dev/docs/apps/build/authentication-authorization/cli-app-authentication).
- [Admin GraphQL API](https://shopify.dev/docs/api/admin-graphql/latest).
- [App Home/App Bridge](https://shopify.dev/docs/api/app-home/latest).
- [Configuração da app](https://shopify.dev/docs/apps/build/cli-for-apps/app-configuration).
- [Estrutura app/web](https://shopify.dev/docs/apps/build/cli-for-apps/app-structure).
- [app dev](https://shopify.dev/docs/api/shopify-cli/app/app-dev),
  [config link](https://shopify.dev/docs/api/shopify-cli/app/app-config-link) e
  [deploy](https://shopify.dev/docs/api/shopify-cli/app/app-deploy).
- [Scaffold e pré-requisitos](https://shopify.dev/docs/apps/build/scaffold-app).
- [Drizzle/PostgreSQL](https://orm.drizzle.team/docs/get-started-postgresql).
- [Fonte oficial fixada do SDK](https://github.com/Shopify/shopify-app-js/tree/9e452e502f87c72d4dd063d3b598b1a34f3a5534/packages/apps/shopify-app-react-router/src/server).
- [Decoder JWT fixado](https://github.com/Shopify/shopify-app-js/blob/9e452e502f87c72d4dd063d3b598b1a34f3a5534/packages/apps/shopify-api/lib/session/decode-session-token.ts).
- [Contrato SessionStorage](https://github.com/Shopify/shopify-app-js/blob/%40shopify%2Fshopify-app-session-storage%407.0.1/packages/apps/session-storage/shopify-app-session-storage/src/types.ts).

Não foram executadas autenticação real, migrações ou operações Shopify/DB. As
indicações de autorização e CI nas secções 12b/12d são históricas. C2.2a já foi
integrada e validada em CI; o estado atual C2.2b consta da secção 12e e do
relatório de execução. A próxima ação é auditoria do Cursor antes de qualquer
commit C2.2b. Uma instalação limpa dos pins anteriores não demonstra
compatibilidade com SDKs não instalados; os restantes incrementos continuam
dependentes de autorização separada.
