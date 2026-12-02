# Jaguatá

[![CI](https://github.com/anatomazellioficial/jaguata/actions/workflows/ci.yml/badge.svg)](https://github.com/anatomazellioficial/jaguata/actions/workflows/ci.yml)
[![CodeQL](https://github.com/anatomazellioficial/jaguata/actions/workflows/codeql.yml/badge.svg)](https://github.com/anatomazellioficial/jaguata/actions/workflows/codeql.yml)

Plataforma de *matchmaking* B2B que conecta **empresas** (foco em PMEs) a **ONGs** do terceiro setor. A ONG funciona como a "máquina de SDR" do RH da empresa: pré-qualifica, **chancela** e envia talentos em vulnerabilidade social (todos **maiores de 18 anos**) para as vagas cadastradas. Alinhada ao ODS 8 (trabalho decente).

## Sumário

- [Regras de negócio](#regras-de-negócio)
- [Arquitetura](#arquitetura)
- [Como rodar](#como-rodar)
- [Variáveis de ambiente](#variáveis-de-ambiente)
- [Integrações externas (Receita e CEP)](#integrações-externas-receita-e-cep)
- [Matching e filtros](#matching-e-filtros)
- [Contas e LGPD](#contas-e-lgpd)
- [API](#api)
- [Testes](#testes)
- [Integração contínua (CI)](#integração-contínua-ci)
- [SEO, metadados e ícones](#seo-metadados-e-ícones)
- [Acessibilidade e desempenho](#acessibilidade-e-desempenho)
- [Protótipo para apresentações](#protótipo-para-apresentações)
- [Produção: Supabase, Render e Vercel](#produção-supabase-render-e-vercel)
- [Segurança](#segurança)
- [Estrutura do repositório](#estrutura-do-repositório)
- [Limitações conhecidas e próximos passos](#limitações-conhecidas-e-próximos-passos)

## Regras de negócio

| Regra | Onde é garantida |
|---|---|
| **Idade mínima de 18 anos** | `CHECK` + *trigger* no banco, validação na entidade e no serviço |
| **Porte da empresa** (MEI, ME, EPP, Demais) definido pela **Receita Federal**, nunca pelo nº de funcionários nem informado pelo usuário | consulta do CNPJ no cadastro |
| **Dados oficiais não são digitados**: razão social, CNAE, porte, endereço e coordenadas vêm da Receita e do CEP | `AuthService` + `ConsultaService` |
| **Só CNPJ ativo** pode se cadastrar | situação cadastral na Receita |
| **Cardápio de cargos fechado**: Aprendiz, Estagiário, Trainee, Assistente, Analista, Coordenador, Gerente, Diretor, CEO | `enum` no banco, na API e no frontend |
| **Analista em 3 níveis** (Júnior, Pleno, Sênior), cada um com o seu template e a sua faixa salarial | `Senioridade`, `CatalogoCargos.de(cargo, senioridade)` |
| **Nível da ONG (1, 2, 3) pelo volume** do banco de talentos, recalculado a cada cadastro/anonimização/exclusão; as ONGs menores abrem a distribuição em lote | `NivelCapacidadeService`, `GET /api/ongs/{id}/capacidade` |
| **Módulo Educativo** para a empresa: guias de RH (onboarding 30-60-90, retenção, sucessão e integração de pessoas indicadas por ONGs) com checklist salvo no navegador | `frontend/src/lib/educativo.ts`, aba **Aprender** |
| **Chancela da ONG**: ao enviar o candidato, a ONG escreve a **referência técnica e a comportamental** (obrigatórias); a empresa as lê com o nome da ONG | `MatchService.avancar`, [veja abaixo](#chancela-da-ong-referência-técnica-e-comportamental) |
| **Templates do cardápio**: ao escolher o cargo, a vaga carrega as **responsabilidades** (a empresa marca e desmarca, sem texto livre) e uma **faixa salarial de referência** (editável dentro de uma folga) | `CatalogoCargos`, `GET /api/cardapio/cargos`, [veja abaixo](#templates-de-cargo-responsabilidades-e-faixa-salarial) |
| **Matriz de Complexidade**: MEI/ME/EPP que abrem "Diretor" ou "CEO" são exibidas à ONG como *Coordenador/Gerente* | `NivelCargo.tituloExibicaoPara` |
| **Jovem Aprendiz**: só candidatos de 18 a 24 anos | *trigger* no banco, entidade `Match` e consulta de match |
| **Match explicável** por território, modelo, setor, formação, habilidades, regime e prioridade (vagas afirmativas) | `MatchService` + `MatchScoreCalculator` (veja [Matching e filtros](#matching-e-filtros)) |
| **Estágio**: só candidatos com curso técnico ou superior **em andamento** | consulta, *trigger* no banco e entidade `Match` |
| **Funil**: Sugerido → Enviado → Entrevista → Contratado (ou Recusado) | `StatusMatch` + validação de transições |
| **Só ONGs verificadas** entram em matches | consulta de elegíveis + painel de admin |
| **Contratar preenche a vaga**: a vaga vira `PREENCHIDA`, as demais pendências dela (sugeridas, enviadas, em entrevista) são encerradas como recusadas e só se avança em vaga aberta | `MatchService.avancar` |
| **Quem já foi contratado não é sugerido de novo** e não pode ser contratado duas vezes | consulta de elegíveis + `MatchService` |


## Arquitetura

```
Navegador ──► Next.js (BFF)  ──► Spring Boot (API REST) ──► PostgreSQL + PostGIS
              cookie httpOnly      JWT HS256, rate limit        Flyway
```

- **Banco**: PostgreSQL 16 com PostGIS. Esquema versionado com Flyway (`V1` schema, `V2` usuários).
- **Backend**: Java 17, Spring Boot 3 (JPA/Hibernate, Spring Security como *resource server*, Flyway).
- **Frontend**: Next.js (App Router), TypeScript, Tailwind CSS 4, Framer Motion, fonte Lexend.
- **BFF**: o navegador nunca fala com a API diretamente. O Next guarda o JWT em um cookie `httpOnly` e o repassa como `Bearer` pelo proxy `/api/proxy/*`; o JavaScript da página nunca vê o token.
- **Papéis**: `EMPRESA`, `ONG` e `ADMIN`, com checagem de posse (uma empresa só age sobre as próprias vagas, uma ONG só sobre os próprios candidatos e matches).

## Como rodar

Pré-requisitos: Docker (e, para desenvolvimento sem Docker, JDK 17, Maven 3.9+ e Node 22+).

### Com Docker Compose

```bash
export JWT_SECRET="$(openssl rand -base64 48)"
export ADMIN_EMAIL="voce@exemplo.com"
export ADMIN_PASSWORD="uma-senha-longa-e-unica"
docker compose up --build
```

- Frontend: <http://localhost:3000>
- **E-mails de desenvolvimento** (verificação de conta, senha): <http://localhost:8025> (Mailpit; se a porta estiver ocupada, defina `MAILPIT_PORT`). Em produção, remova o serviço `mailpit` e configure um SMTP real.
- API e banco ficam acessíveis **somente em `127.0.0.1`** (backend `8080`, banco `5432`).
- Se alguma porta já estiver em uso, defina `FRONTEND_PORT`, `BACKEND_PORT` ou `DB_PORT`.
- O primeiro usuário `ADMIN` é criado a partir de `ADMIN_EMAIL` / `ADMIN_PASSWORD` **se ainda não existir** (o bootstrap não altera a senha de uma conta existente).

### Sem Docker (desenvolvimento)

```bash
# banco (PostGIS)
docker compose up -d db

# backend
cd backend
export JWT_SECRET="$(openssl rand -base64 48)"
mvn spring-boot:run

# frontend
cd frontend
npm install
BACKEND_URL=http://localhost:8080 npm run dev
```

## Variáveis de ambiente

### Backend

| Variável | Padrão | Descrição |
|---|---|---|
| `JWT_SECRET` | — (**obrigatória**) | Segredo HS256, mínimo de 32 bytes. Sem valor padrão de propósito. |
| `JWT_TTL` | `PT15M` | Validade do access token (curto). A sessão longa é o refresh token. |
| `REFRESH_DIAS` | `30` | Validade do refresh token (sessão "lembrada"). |
| `TOKEN_EMAIL_HORAS` / `TOKEN_SENHA_MINUTOS` | `24` / `30` | Validade dos links de verificação de e-mail e de redefinição de senha. |
| `SPRING_MAIL_HOST` / `_PORT` / `_USERNAME` / `_PASSWORD` / `_AUTH` / `_STARTTLS` | — | SMTP para os e-mails transacionais. |
| `MAIL_FROM` | `Jaguatá <nao-responda@jaguata.local>` | Remetente. |
| `MAIL_MODO` | `smtp` | `log` escreve os e-mails (com links) no log: **só desenvolvimento**. |
| `APP_BASE_URL` | `http://localhost:3000` | Endereço público do frontend, usado nos links dos e-mails. |
| `RATE_LIMIT_CONTA_PER_HOUR` | `10` | Operações de e-mail transacional por hora, por IP. |
| `JWT_ISSUER` | `jaguata` | Emissor exigido na validação do token. |
| `DB_URL` / `DB_USER` / `DB_PASSWORD` | `…/jaguata` | Conexão com o banco. |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | vazio | Cria o primeiro admin (senha com 10+ caracteres). |
| `RATE_LIMIT_ENABLED` | `true` | Liga/desliga o rate limit. |
| `RATE_LIMIT_LOGIN_PER_MINUTE` | `10` | Tentativas de login por minuto, por IP. |
| `RATE_LIMIT_REGISTRO_PER_HOUR` | `5` | Cadastros por hora, por IP. |
| `RATE_LIMIT_API_PER_MINUTE` | `120` | Requisições por minuto, por usuário (ou IP sem token). |
| `RATE_LIMIT_CONSULTA_PER_MINUTE` | `30` | Consultas de CNPJ/CEP por minuto, por usuário (ou IP sem token). |
| `BRASILAPI_URL` | `https://brasilapi.com.br` | Fonte de CNPJ (Receita) e CEP. |
| `NOMINATIM_URL` | `https://nominatim.openstreetmap.org` | Fonte de reserva para coordenadas. |
| `INTEGRACOES_CONNECT_TIMEOUT_MS` / `INTEGRACOES_READ_TIMEOUT_MS` | `3000` / `6000` | Timeouts das consultas externas. |
| `CNPJ_CACHE_HOURS` / `CEP_CACHE_DAYS` | `24` / `30` | Validade do cache das consultas. |
| `RATE_LIMIT_TRUSTED_PROXY_HOPS` | `0` | Nº de proxies confiáveis à frente (veja [Segurança](#segurança)). |
| `SITE_URL` (frontend) | `http://localhost:3000` | Endereço público do site (canonical, sitemap, Open Graph). |
| `LOGIN_MAX_FAILURES` / `LOGIN_LOCK_MINUTES` | `5` / `15` | Bloqueio da conta após falhas seguidas de login. |
| `MAX_BODY_BYTES` | `65536` | Tamanho máximo do corpo das requisições. |
| `RATE_LIMIT_STORE` | `memory` | `memory` (por instância) ou `redis` (limites e bloqueio de login **compartilhados** entre réplicas). |
| `REDIS_HOST` / `REDIS_PORT` / `REDIS_PASSWORD` | `localhost` / `6379` / — | Só usados com `RATE_LIMIT_STORE=redis`. |
| `REFRESH_GRACE_SEGUNDOS` | `10` | Tolerância a renovações simultâneas do mesmo refresh token (várias réplicas do BFF). `0` desliga. |
| `SESSAO_CACHE_SEGUNDOS` | `5` | Cache da checagem "sessão ativa" do access token (revogação vale na hora na instância que revoga; nas outras, em até este prazo). |
| `TOTP_KEY` | derivada de `JWT_SECRET` | Chave que cifra os segredos do 2FA em repouso. Defina uma própria em produção. |

### Frontend

| Variável | Padrão | Descrição |
|---|---|---|
| `BACKEND_URL` | `http://localhost:8080` | Endereço interno da API. |

## Integrações externas (Receita e CEP)

O cadastro **não aceita** razão social, CNAE, porte, endereço nem coordenadas do usuário: o cliente informa o CNPJ e o servidor busca o resto.

| Dado | Fonte | Observação |
|---|---|---|
| CNPJ (razão social, CNAE, porte, situação, sede, natureza jurídica) | [BrasilAPI](https://brasilapi.com.br) (dados da Receita Federal) | só CNPJs com situação **ativa** se cadastram |
| CEP → endereço e coordenadas | BrasilAPI (CEP v2) | fonte principal |
| Coordenadas de reserva | [Nominatim / OpenStreetMap](https://nominatim.org) | por CEP → por rua e cidade → por cidade; a precisão (`CEP`, `RUA`, `CIDADE`) é informada |

**Como o porte é definido:** MEI se a empresa é optante pelo MEI; senão, o código de porte da Receita (1 = ME, 3 = EPP, 5 = demais). Porte "não informado" é tratado como `DEMAIS` (régua de cargos estrita, sem rebaixamento).

**Comportamento e resiliência**
- Validação local do CNPJ (dígitos verificadores) e do CEP antes de qualquer chamada externa.
- Cache em memória (CNPJ 24 h, CEP 30 dias) e timeouts curtos; **falhas nunca são cacheadas**.
- Fonte fora do ar ou lenta → `503` com `Retry-After`; CNPJ/CEP inexistente → `404`/`422`.
- As consultas externas rodam **antes** da transação do banco, para não segurar conexão enquanto esperam a rede.
- O Nominatim público pede no máximo ~1 requisição por segundo e um `User-Agent` identificando a aplicação: ambos são respeitados (configure `INTEGRACOES_USER_AGENT`). Em alto volume, use uma instância própria ou outro provedor.
- Pontos fora do território brasileiro ou (0,0) são descartados.

**Privacidade (LGPD):** para as fontes externas só trafegam **CNPJ, CEP e nomes de rua/cidade** (dados públicos). Nenhum nome, e-mail ou dado de candidato é enviado. A resposta da Receita inclui o quadro societário (nomes de pessoas físicas): ele **nunca é lido, guardado nem exposto**. As rotas `/api/consulta/**` são públicas (o cadastro ainda não tem conta), por isso têm rate limit próprio e só devolvem dados públicos.

## Chancela da ONG: referência técnica e comportamental

O envio do candidato à empresa é um "pitch" de indicação chancelada: `PATCH /api/matches/{id}/status` com `status: ENVIADO` exige `chancelaTecnica` e `chancelaComportamental` (de **20 a 600 caracteres** cada, sem espaços nas pontas; sem isso, `422` e o candidato continua sugerido). Nos demais passos do funil o campo é ignorado, e a chancela não pode ser reescrita depois.

- **Quem lê:** a empresa (`GET /api/vagas/{id}/matches` → `chancela: { ong, tecnica, comportamental, em }`) e a própria ONG (`GET /api/ongs/{id}/matches`). Antes do envio, e em envios anteriores a este recurso, o campo vem nulo.
- **Privacidade:** o texto é livre, então a tela avisa para **não escrever dados sensíveis** (saúde ou deficiência, gênero, raça/cor, religião, antecedentes, endereço). Os e-mails de aviso continuam sem nome de candidato e **nunca** trazem a chancela; a auditoria registra o envio, não o texto.
- **LGPD:** a chancela fala da pessoa, então **entra na exportação** dos dados do titular (`participacoes[].chancelaTecnica/chancelaComportamental`) e é **apagada na anonimização**.
- **Banco:** migration `V9` (`matches.chancela_tecnica`, `chancela_comportamental`, `chancela_em`).

## Templates de cargo: responsabilidades e faixa salarial

Cada cargo do cardápio tem um template em `domain/CatalogoCargos.java` (e a cópia reduzida usada no protótipo `/demo`). `GET /api/cardapio/cargos` devolve, por cargo, as responsabilidades sugeridas, a **faixa de referência** (R$/mês) e os **limites aceitos**.

- **Responsabilidades:** a empresa escolhe entre as do cargo (sem texto livre). Fora do template, a API recusa (`422`); lista vazia = todas.
- **Faixa salarial (opcional):** os dois valores juntos (mínimo ≤ máximo), dentro de uma folga em torno da referência (**metade do piso até o dobro do teto**). Serve de trava contra erro de digitação (um zero a mais). Sem faixa, a vaga mostra "não informada".
- **Visão da ONG:** `GET /api/ongs/{id}/matches` traz `vaga: { responsabilidades, salarioMin, salarioMax }`. Numa vaga **rebaixada** pela Matriz de Complexidade (Diretor/CEO de MEI/ME/EPP), a ONG vê o template e o **teto de Gerente**, nunca o de Diretor/CEO, para não expor a remuneração real da empresa.
- **Banco:** migration `V8` (`vagas.responsabilidades`, `salario_min`, `salario_max`, com `CHECK` de coerência).

**Analista em três níveis:** o cargo "Analista" tem `senioridade` (`JUNIOR`, `PLENO` ou `SENIOR`), cada uma com **responsabilidades e faixa próprias** (Júnior R$ 2.500 a 4.000, Pleno R$ 4.000 a 6.500, Sênior R$ 6.500 a 10.000 de referência). Na API o campo é opcional (ausente = Pleno) e ignorado nos outros cargos; o título exibido vira "Analista Júnior/Pleno/Sênior". `GET /api/cardapio/cargos` traz um `senioridades[]` no Analista. Banco: migration `V10` (coluna `senioridade` com `CHECK`; as vagas de Analista anteriores viraram Pleno).

> **Atenção:** as faixas são **referências de mercado para PMEs**, não uma tabela oficial. Revise-as com a área de RH ou uma pesquisa salarial antes de usar em produção e atualize num lugar só (`CatalogoCargos`).

## Nível (banda) da ONG e o pool de ONGs

A banda da ONG é **calculada pelo sistema** a partir dos candidatos ativos (sem os anonimizados): **Nível 1** abaixo de 50, **Nível 2** de 50 a 199 e **Nível 3** a partir de 200. Os limiares são configuráveis (`ONG_NIVEL_2_MINIMO` e `ONG_NIVEL_3_MINIMO`). Toda ONG começa no Nível 1; o campo `nivelCapacidade` do cadastro é aceito só por compatibilidade e **ignorado**. O nível é recalculado a cada cadastro, anonimização e exclusão de candidato, e o painel da ONG mostra o nível e quanto falta para o próximo (`GET /api/ongs/{id}/capacidade`).

**Pool de ONGs (busca em lote com `distribuir=true`):** as sugestões são repartidas entre as ONGs em rodadas, uma de cada vez, e as **menores abrem cada rodada**: com uma cota curta, ela não fica toda com as ONGs maiores. Dentro do mesmo nível, vale o melhor candidato. Banco: migration `V11` recalcula as ONGs existentes.

## Módulo Educativo

A aba **Aprender** da empresa traz quatro guias de RH (conteúdo estático em `frontend/src/lib/educativo.ts`, sem depender do backend): **Onboarding 30-60-90**, **Retenção de talentos**, **Planejamento de sucessão** e **Integrando pessoas indicadas por ONGs**. Cada guia tem passo a passo em checklist (o progresso fica salvo no navegador, em `localStorage`), roteiros copiáveis, indicadores com a fórmula e cuidados (inclusive de privacidade). É conteúdo de referência: não substitui orientação jurídica, contábil ou de saúde e segurança do trabalho.

## Matching e filtros

**Elegibilidade (regras duras, nunca pontuam):** ONG verificada · candidato não anonimizado · vaga aberta · dentro do raio (vaga remota ignora a distância) · Aprendiz de 18 a 24 anos · Estagiário com técnico/superior em andamento · não sugerido antes para a vaga · não contratado.

**Score v2 (0–100), com explicação por critério** (`motivos` em cada match; a empresa vê o botão *Por quê?*):

| Critério | Pontos | Como pontua |
|---|---|---|
| Território | 30 | decai linearmente com a distância até o raio; remoto = máximo |
| Modelo de trabalho | 10 | preferência coincide = 10; híbrido de um dos lados = 5 |
| Setor | 15 | setor da empresa (divisão do CNAE) × áreas de atuação da ONG; ONG sem áreas = neutro (7,5) |
| Formação | 15 | escolaridade mínima da vaga; um nível abaixo = 5; sem dado = 5; sem exigência = 15 |
| Habilidades | 15 | proporção das habilidades desejadas que o candidato tem (sem acento/caixa) |
| Regime | 5 | CLT / PJ / Cooperado preferido pelo candidato |
| Prioridade | 10 | só em vagas afirmativas: quem pertence a um grupo priorizado recebe os 10 pontos; vaga comum dá 10 a todos |

Critério que a vaga não exige vale o máximo. Dados antigos sem os novos campos recebem pontuação neutra, não são excluídos.

**Filtros da empresa** (`POST /api/vagas/{id}/matches/sugestoes?raioKm=&limite=&modelo=&escolaridadeMin=&regime=&skills=a,b`): modelo preferido, escolaridade mínima, regime e habilidades obrigatórias. São **apenas critérios profissionais**: de propósito, não existem filtros por idade, gênero ou raça/cor.

**Vagas afirmativas (opt-in):** a empresa escolhe grupos (PCD, egressos, 50+, mulheres, pessoas negras, indígenas, pessoas trans e não binárias) e **precisa justificar** (mín. 20 caracteres; a ação fica na auditoria). Os grupos só **somam pontos** no ranking; ninguém é excluído.

**Privacidade das autodeclarações:** gênero e raça/cor são opcionais, declarados pelo(a) assistido(a), usados só para esse critério, **nunca expostos às empresas** (nem nos matches, nem nos motivos), exportados apenas ao próprio titular e apagados na anonimização. **A empresa não recebe a nota:** vê só a **posição no ranking** (`#1`, `#2`…) e os motivos **sem** o critério de prioridade; a ONG, que conhece as autodeclarações dos seus assistidos, vê a nota completa. Isso elimina a dedução direta por "10 pontos de diferença". Limitação residual: uma empresa que abre vaga afirmativa para um único grupo ainda pode suspeitar de quem está acima de quem; reduz-se, não se elimina.

**Áreas de atuação da ONG:** `GET`/`PUT /api/ongs/{id}/setores`. Catálogos de formulários em `GET /api/cardapio/perfil`.

## Contas e LGPD

### Termos e avisos
- **Novo aceite dos Termos**: ao mudar `Termos.VERSAO`, empresas e ONGs que aceitaram uma versão anterior recebem `403` com `codigo: TERMOS_DESATUALIZADOS` em toda a API (exceto `/api/conta/**` e `/api/auth/**`) e o frontend leva a `/aceitar-termos`. O aceite registra versão e data na auditoria.
- **Avisos por e-mail** (ligados por padrão; em *Minha conta* dá para desligar tudo ou por tipo): ONG recebe "novas sugestões", "candidato chamado para entrevista" e "contratação"; a empresa recebe "ONG enviou um candidato". Há duas preferências por tipo (**novas sugestões** e **andamento do funil**) e a opção **resumo diário**: quem a escolhe não recebe e-mails na hora; os eventos entram numa fila e saem num único e-mail às 08:00 (Brasília; `app.notificacoes.resumo-cron` muda o horário). Os e-mails **nunca citam nome de candidato** (só o título da vaga e quantidades), vão a quem tem o e-mail verificado e o envio imediato só acontece **depois do commit** da operação.

### Gestão de usuários (administração)
Aba **Usuários** em `/admin` (só `ROLE_ADMIN`): lista paginada das contas de acesso com busca por e-mail, razão social ou CNPJ e filtros por perfil e situação (ativa, suspensa, e-mail não confirmado).

| Ação | Endpoint | Efeito |
|---|---|---|
| Listar | `GET /api/admin/usuarios?papel&status&busca&pagina&tamanho` | Nunca devolve hash de senha nem segredo do 2FA |
| Suspender | `POST /api/admin/usuarios/{id}/suspender` (`motivo` opcional, até 200 caracteres) | Encerra todas as sessões na hora, bloqueia login e renovação de token, avisa o titular por e-mail |
| Reativar | `POST /api/admin/usuarios/{id}/reativar` | Libera o acesso e avisa o titular |
| Link de senha | `POST /api/admin/usuarios/{id}/link-de-senha` | Envia ao **e-mail da própria conta** o link de redefinição (ou de verificação, se o e-mail não foi confirmado); respeita o intervalo de 60 s. A administração nunca vê nem define a senha |
| Excluir acesso | `DELETE /api/admin/usuarios/{id}` | Remove a conta de acesso e as sessões; os dados cadastrais da empresa ou ONG permanecem |
| Convidar administrador | `POST /api/admin/administradores` (`email`) | Cria a conta ADMIN com uma senha aleatória que ninguém conhece e envia ao e-mail informado um link (**72 h**, uso único) para a própria pessoa definir a senha; o link também confirma o e-mail. A conta pendente aparece como "E-mail não confirmado" e tem o botão **Reenviar convite** |

- Contas de **administrador não podem ser suspensas nem excluídas** por esta tela.
- Quem recebe o convite deve ativar a **verificação em duas etapas** em *Conta*. O convite aparece na auditoria como `ADMIN_CONVIDADO`, sem e-mail.
- Quem está suspenso só descobre isso **depois de acertar a senha** (senha errada continua `401`), para não revelar quais e-mails existem. O fluxo "esqueci a senha" ignora contas suspensas.
- Tudo vai para a auditoria (`USUARIO_SUSPENSO`, `USUARIO_REATIVADO`, `USUARIO_LINK_ENVIADO`, `USUARIO_EXCLUIDO_PELA_ADMINISTRACAO`) **sem e-mail e sem o motivo**: o motivo fica só na conta, visível à administração.

### Lote, distribuição entre ONGs e relatórios
- **Vagas em lote**: `POST /api/empresas/{id}/vagas/lote` cria até 20 vagas iguais de uma vez (cada uma com o seu funil). No frontend: campo *Quantidade de vagas* no formulário.
- **Busca em lote**: `POST /api/empresas/{id}/vagas/sugestoes-em-lote` roda o match em **todas as vagas abertas**, da mais antiga à mais nova; cada candidato é sugerido a **uma só vaga** do lote (as seguintes o excluem), evitando que 10 vagas iguais recebam os mesmos 10 nomes.
- **Distribuir entre ONGs** (`distribuir=true`, também na busca de uma vaga só): as sugestões são repartidas entre as ONGs, uma de cada vez e sempre a melhor que resta de cada uma, em vez de a ONG com mais candidatos bem pontuados ficar com todas.
- **Relatórios de impacto (ESG)**: `GET /api/empresas/{id}/impacto` e `GET /api/ongs/{id}/impacto` (abas *Impacto*, com impressão/PDF). Trazem **só totais**: vagas, funil, contratações, tempo médio, ONGs ou empresas parceiras, contratações por setor/ONG e quantas foram em vagas marcadas como afirmativas pela própria empresa. **Não há recorte por gênero, raça/cor, deficiência ou qualquer atributo individual**: com poucas contratações, qualquer recorte desses reidentificaria pessoas.
- **Filtro de idade** (`idadeMin`/`idadeMax` na busca): existe, mas vem **desligado** (`app.matching.filtro-idade=false`; no compose, `FILTRO_IDADE=true` liga). Enquanto estiver desligado a API responde `422` e o frontend não mostra os campos. Só ligue com aval do jurídico: filtrar candidatos por idade pode configurar discriminação; o Aprendiz (18–24) já tem a sua faixa legal aplicada sempre.
- **Exclusão definitiva de candidato**: `DELETE /api/ongs/{id}/candidatos/{cid}?definitivo=true` apaga cadastro, tags e matches, mas **só se a pessoa nunca foi contratada** (`422` caso contrário); o padrão continua sendo a **anonimização**, que preserva o histórico das contratações. Ambas ficam na auditoria.

### Contas e sessões
- **Verificação de e-mail**: o cadastro envia um link (24 h, uso único). Sem confirmar, o login responde `403` com `codigo: EMAIL_NAO_VERIFICADO` — só depois de a senha estar correta, para o login não revelar quais e-mails existem. Há reenvio (no máximo 1 por minuto por conta).
- **Recuperação de senha**: `esqueci` responde sempre `202`, exista ou não o e-mail. O link (30 min, uso único) só é gasto quando a nova senha passa na política. Toda troca de senha **encerra todas as sessões** e envia um aviso de segurança por e-mail.
- **Sessões**: access token JWT de **15 min** + **refresh token opaco e rotativo** (30 dias). Cada renovação revoga o token anterior; **reapresentar um token já usado revoga a sessão inteira** (indício de roubo). Logout revoga no servidor. Só o hash dos tokens vai para o banco.
- **Logout, troca de senha e "sair de todos" valem na hora**: o access token carrega o `sid` (a sessão do refresh token) e só é aceito enquanto essa sessão estiver ativa (consulta com cache de poucos segundos). Antes, um token já emitido seguia válido até expirar.
- **Segundo fator (TOTP, RFC 6238) para administradores**: ativação em *Minha conta* (QR code gerado no navegador; o segredo fica cifrado com AES-GCM no banco). Com o 2FA ligado, o login exige o código; código errado conta para o bloqueio da conta, e um mesmo código não vale duas vezes (anti-replay). Desativar exige senha **e** código novo. Ligar o 2FA é opcional (recomendado a todo admin); não há códigos de recuperação: quem perder o aparelho precisa que alguém com acesso ao banco limpe `usuarios.totp_*`.
- **BFF**: o navegador só tem cookies `httpOnly` (access em `/`, refresh restrito a `/api`). O BFF renova o access sozinho; renovações paralelas compartilham uma única chamada e há uma janela de 30 s para requisições atrasadas, para a rotação não ser confundida com ataque.
- **Conta**: troca de senha, "sair de todos os dispositivos", cópia dos dados e exclusão do acesso (com senha) em `/conta`.
- Tokens e sessões expirados são limpos diariamente.

### LGPD
| Tema | Como está implementado |
|---|---|
| **Termos e Privacidade** | Páginas `/termos` e `/privacidade` (texto-modelo **para revisão jurídica**, com lacunas entre [colchetes]). O aceite é obrigatório no cadastro e grava versão e data. |
| **Consentimento do candidato** | A ONG atesta, no cadastro, que o(a) assistido(a) assinou o termo (texto em `/termos#consentimento`). Ficam registrados versão, data e **qual usuário** atestou. |
| **Acesso e portabilidade** | ONG: `GET /api/ongs/{id}/candidatos/{cid}/dados` (todos os dados + participações). Usuário: `GET /api/conta/dados` (sem hashes). |
| **Eliminação** | ONG: `DELETE …/candidatos/{cid}` **anonimiza** (nome, nascimento, CEP, coordenadas e tags) e encerra pendências; contratações concluídas permanecem sem identificar a pessoa. Usuário: `DELETE /api/conta`. |
| **Minimização** | A lista da ONG não traz CEP nem coordenadas; a ONG só vê o título (já traduzido), as responsabilidades e a faixa salarial da vaga (em vaga rebaixada, os de Gerente); a empresa só vê nome, score e andamento. |
| **Auditoria** | Cadastro, login, troca de senha, exportação, anonimização, verificação de ONG e mudanças do funil ficam em `auditoria` (admin: `GET /api/admin/auditoria`). **Nunca** guarda nomes nem e-mails. |

Rotas novas: `POST /api/auth/{refresh,logout}`, `/api/auth/email/{verificar,reenviar}`, `/api/auth/senha/{esqueci,redefinir}`, `/api/conta/{dados,senha,sessoes/encerrar}` e `DELETE /api/conta`.

## API

Todas as rotas exigem `Authorization: Bearer <jwt>`, exceto `/api/auth/**`. Erros seguem RFC 7807 (`application/problem+json`).

| Método e rota | Quem | Função |
|---|---|---|
| `POST /api/auth/registro/empresa` · `/registro/ong` | público | Cria a conta informando **só o CNPJ** (+ e-mail e senha); dados vêm da Receita. A ONG nasce **não verificada** |
| `GET /api/consulta/cnpj/{cnpj}` | público (rate limit próprio) | Pré-visualiza os dados públicos do CNPJ na Receita |
| `GET /api/consulta/cep/{cep}` | público (rate limit próprio) | Endereço e coordenadas do CEP |
| `POST /api/auth/login` | público | Devolve o JWT |
| `GET /api/cardapio/cargos` | autenticado | Cardápio de cargos, com responsabilidades e faixa salarial de referência de cada um |
| `POST /api/empresas/{id}/vagas` · `GET …/vagas` | empresa dona | Cria e lista vagas (informa o **CEP**; coordenadas são obtidas no servidor) |
| `GET`/`PATCH /api/vagas/{id}[/status]` | empresa dona | Consulta e altera a vaga |
| `POST /api/vagas/{id}/matches/sugestoes?raioKm=&limite=&modelo=&escolaridadeMin=&regime=&skills=` | empresa dona | Roda o motor de match (filtros opcionais) |
| `GET`/`PUT /api/ongs/{id}/setores` · `GET /api/cardapio/perfil` | ONG dona · autenticado | Áreas de atuação da ONG e catálogos de perfil |
| `GET /api/vagas/{id}/matches` | empresa dona | Lista matches da vaga |
| `POST /api/ongs/{id}/candidatos` | ONG dona | Cadastra candidato (18+) com tags (informa o **CEP**) |
| `GET /api/ongs/{id}/matches?status=` | ONG dona | Fila/funil da ONG |
| `PATCH /api/matches/{id}/status` | ONG ou empresa (conforme a etapa) | Avança o funil |
| `GET /api/admin/ongs` · `/resumo` · `/auditoria` · `POST /api/admin/ongs/{id}/verificar` · `/revogar` | admin | Verificação de ONGs, indicadores e trilha de auditoria |
| `GET /api/ongs/{id}/candidatos` · `…/{cid}/dados` · `DELETE …/{cid}` | ONG dona | Lista paginada, exportação e anonimização (LGPD) |
| `/api/auth/refresh` · `/logout` · `/email/*` · `/senha/*` | público | Sessão, verificação de e-mail e recuperação de senha |
| `/api/conta/*` | autenticado | Troca de senha, sessões, dados e exclusão da conta; `GET /conta/termos` e `POST /conta/termos/aceitar`; `PUT /conta/notificacoes`; `/conta/2fa/*` (admin) |
| `PUT`/`DELETE /api/vagas/{id}` | empresa dona | Edita (aberta/pausada, sem candidatos enviados ou em entrevista; descarta as sugestões antigas) ou exclui (sem candidatos em andamento ou contratados) |
| `GET`/`PUT /api/ongs/{id}/candidatos/{cid}` | ONG dona | Carrega e edita o cadastro (as sugestões ainda não enviadas são descartadas); "excluir" continua sendo a anonimização (LGPD) |
| `POST /api/empresas/{id}/vagas/lote` · `…/vagas/sugestoes-em-lote` · `GET …/impacto` | empresa dona | Cria vagas em lote, busca em lote (sem repetir candidato; `distribuir`) e relatório de impacto |
| `GET /api/ongs/{id}/impacto` · `DELETE …/candidatos/{cid}?definitivo=true` | ONG dona | Relatório de impacto; exclusão definitiva (só sem contratação) |
| `GET /api/cardapio/recursos` | autenticado | Recursos ligados por configuração (ex.: filtro de idade) |
| `GET /api/cardapio/skills` | autenticado | Habilidades sugeridas (texto livre continua permitido e é padronizado quando coincide com o catálogo) |

Contratar é terminal: fecha a vaga (reabra com `PATCH /api/vagas/{id}/status` se precisar de outra contratação; pendências já encerradas não voltam).

Quem move cada etapa do funil: **ONG** → `ENVIADO`; **empresa dona da vaga** → `ENTREVISTA` e `CONTRATADO`; **ambas** → `RECUSADO`.

Códigos relevantes: `400` dados inválidos (inclui CNPJ com dígito verificador errado) · `401` sem/inválido token · `403` sem permissão · `413` corpo grande demais · `404` CNPJ/CEP inexistente · `422` regra de negócio (inclui CNPJ inativo) · `503` Receita/CEP indisponíveis · `429` limite de taxa (cabeçalho `Retry-After`).

## Testes

```bash
cd backend && mvn test        # requer Docker (Testcontainers sobe um PostGIS real)
cd frontend && npm run typecheck
cd frontend && npm test       # Vitest (19): utilitários, CSP/guarda de rotas (proxy), SEO, componentes e login com 2FA
cd frontend && npm run e2e    # Playwright (17): 8 jornadas + varredura de acessibilidade (axe), veja abaixo
```

### Teste ponta a ponta no navegador (Playwright)
Roda contra a stack real do *compose*, com as APIs públicas (BrasilAPI) simuladas por um dublê local, para ser determinístico e não depender da internet. Ele cria uma ONG e uma empresa, **verifica a ONG como admin** e percorre: **funil completo** (ONG envia → empresa entrevista e contrata, com avisos por e-mail sem nomes), relatórios de impacto, criação e busca em lote, exclusão definitiva, **bloqueio por Termos desatualizados** (altera a versão aceita via `docker exec` no contêiner do banco; defina `E2E_DB_CONTAINER` se o nome mudar), áreas de atuação e cadastro/edição de candidato (ONG); criação de vaga com requisitos e vaga afirmativa, busca com filtros, ranking, "Por quê?", edição e exclusão (empresa); avisos por e-mail e "Sair" na página de Conta; menu inferior no celular; e a tela de aceite de Termos.

```bash
cd frontend
npx playwright install chromium              # uma vez
node e2e/mock-apis.mjs &                     # dublê da BrasilAPI na porta 4010
# em outro terminal, suba a stack apontando para o dublê e com limites folgados (muitos logins/cadastros seguidos):
BRASILAPI_URL=http://host.docker.internal:4010 NOMINATIM_URL=http://host.docker.internal:4010 \
RATE_LIMIT_REGISTRO_PER_HOUR=10000 RATE_LIMIT_LOGIN_PER_MINUTE=10000 JWT_SECRET=... ADMIN_EMAIL=... ADMIN_PASSWORD=... \
  docker compose up --build -d
npm run e2e                                  # E2E_BASE / E2E_API / E2E_MAILPIT / ADMIN_EMAIL / ADMIN_PASSWORD se as portas mudarem
```
Capturas das telas ficam em `frontend/e2e/telas/` (fora do Git).

A suíte do backend (148 testes) cobre: regras de negócio, **matching** (pesos do score, estágio, filtros, vagas afirmativas, privacidade das autodeclarações, áreas da ONG), migration e restrições do banco, consulta geográfica, API ponta a ponta com papéis e posse, área admin e **segurança** (rate limit, bloqueio de conta, cabeçalhos, política de senha, validação de JWT, limite de corpo) **contas e LGPD** (verificação, recuperação de senha, rotação e reuso de refresh token, consentimento, exportação, anonimização, auditoria sem dados pessoais) e **endurecimento** (revogação imediata do access token, 2FA TOTP com vetores da RFC 6238, anti-replay, tolerância de refresh simultâneo, rate limit em Redis real compartilhado entre instâncias) **recursos** (aceite de Termos, avisos por e-mail sem dados pessoais, resumo diário e preferências, edição e exclusão de vaga e candidato, exclusão definitiva, padronização de habilidades, cadastro sem enumeração de e-mails, relatórios sem dados de grupos, lote e distribuição entre ONGs, filtro de idade ligado e desligado, revogação de sessão compartilhada via Redis) e **integrações** (clientes reais testados contra um servidor HTTP local que simula respostas, falhas e lentidão; nenhum teste usa a internet).

## Integração contínua (CI)

`.github/workflows/ci.yml` roda em todo *push* na `main`, em *pull requests* e sob demanda (um push novo cancela a execução anterior da mesma branch):

| Job | O que faz |
|---|---|
| **Backend (Maven)** | `mvn verify` com Testcontainers (PostGIS e Redis reais; o runner já traz Docker). Em falha, publica os relatórios do Surefire |
| **Frontend** | `tsc`, Vitest, `next build` e `npm audit --omit=dev --audit-level=high` |
| **E2E (Playwright)** | Gera segredos efêmeros, sobe o dublê da BrasilAPI e a stack via `docker compose up --build`, espera ficar pronta e roda a jornada no Chromium. Em falha, publica logs da stack, capturas e traços |
| **CI ok** | Resume os três: use **este** job como verificação obrigatória na proteção de branch |

Outros arquivos: `codeql.yml` (CodeQL `security-extended` para Java e TypeScript, em push/PR e toda segunda) e `dependabot.yml` (Maven, npm, Actions e Docker, semanal, com atualizações menores agrupadas).

Para exigir o CI antes de integrar: *Settings → Branches → Branch protection rule* na `main`, marcando **Require status checks to pass** com o job `CI ok`. Os segredos do E2E são gerados na hora (`openssl rand`), então não há nenhum *secret* a cadastrar.

## SEO, metadados e ícones

- **Metadados** (`src/app/layout.tsx`): título com *template* (`Página · Jaguatá`), descrição, palavras-chave, canonical, Open Graph e Twitter Card, `theme-color`, idioma `pt-BR` e dados estruturados *schema.org* (Organization e WebSite em JSON-LD). Cada rota tem o seu título/descrição em `layout.tsx` próprio.
- **Indexação**: só a página inicial, cadastro, login, Termos e Privacidade são indexáveis. Áreas logadas e telas de fluxo (verificação de e-mail, redefinição de senha, aceite de termos) saem com `noindex, nofollow` e também em `robots.txt`; `/sitemap.xml` lista apenas as públicas.
- **Endereço público**: defina `SITE_URL` (ex.: `https://jaguata.org.br`) no frontend; ele alimenta canonical, sitemap, Open Graph e JSON-LD. Sem ele, usa `http://localhost:3000`.
- **Ícones do "J"**: `favicon.ico` (16/32/48), `icon.svg`, `apple-icon.png`, ícones do manifesto web (192/512 e *maskable*) e a imagem de compartilhamento 1200×630 (com a fonte Lexend). Tudo é gerado do mesmo desenho da logo por `npm run icones` (`frontend/scripts/gerar-icones.mjs`) e os arquivos ficam versionados; rode de novo só se a logo mudar.

## Acessibilidade e desempenho

**Como medir** (a stack precisa estar no ar; veja *Teste ponta a ponta* acima):

```bash
cd frontend
npm run a11y          # axe-core (WCAG 2.0/2.1/2.2 nível AA + boas práticas): páginas públicas e logadas, desktop e celular
npm run lighthouse    # Lighthouse no celular: acessibilidade, boas práticas e SEO exigem 100; desempenho tem piso
A11Y_RELATORIO=1 npx playwright test acessibilidade.spec.ts   # modo medição: imprime tudo em vez de falhar
```
Os dois rodam no job **E2E** do CI. A varredura axe cobre também estados interativos (diálogos abertos, abas, painéis expansíveis, resultado do CEP) e espera as animações de entrada assentarem, porque o contraste só vale no estado final.

**Resultado da auditoria (Lighthouse, celular):** acessibilidade, boas práticas e SEO = **100** em todas as páginas públicas; desempenho de **88 a 97** (a página inicial foi de 71 para 94 e o cadastro teve o LCP de 3,3 s para 0,8 s). A varredura axe: **0 violações**.

**O que foi corrigido e por quê**
- **Contraste (WCAG 1.4.3):** o cinza dos rótulos (`#5b6b82`) dava 4,49:1 sobre o controle segmentado e passou a `#526279` (5,1:1); o texto de erro sobre fundo tingido de tijolo (4,44:1) usa `--color-brick-ink` (`#a43322`, 5,6:1). A cor da marca não mudou.
- **Foco visível (1.4.11):** o contorno laranja dava 2,4:1; agora é azul-marinho com halo claro (e creme sobre fundos escuros).
- **Estrutura e teclado:** marcos `header`/`main`, link "Pular para o conteúdo", títulos em ordem (`h1` → `h2`), abas navegáveis por setas/Home/End (padrão WAI-ARIA), foco preso e devolvido nos diálogos, mensagens de erro ligadas ao campo (`aria-invalid`/`aria-describedby`) e anunciadas (`role="alert"`).
- **Movimento:** `prefers-reduced-motion` desliga as animações (JS e CSS).
- **Celular:** a página da empresa estourava a largura e os nomes de candidatos eram cortados para uma letra; as linhas agora quebram corretamente.
- **Desempenho:** o `framer-motion` é carregado sob demanda (`LazyMotion`), a entrada do herói e do cartão de login são CSS puro (antes o texto nascia invisível esperando JavaScript, o que atrasava o LCP), os blobs borrados animados só existem em telas médias para cima e o vidro fosco usa desfoque menor no celular.

**Limites desta auditoria:** ferramentas automáticas pegam só parte dos problemas de acessibilidade. Ainda vale testar à mão com um leitor de tela (NVDA/VoiceOver), zoom de 200% e navegação só por teclado, e com usuários reais (especialmente pessoas com deficiência). As medições de desempenho usam um servidor local com CPU reduzida pelo Lighthouse; os valores variam de uma execução para outra, por isso o limite do CI é um piso (60) e não a meta (85).

## Protótipo para apresentações

`/demo` é um **passeio guiado** pelo fluxo completo, no mesmo visual da plataforma, para apresentar como ela funciona sem precisar de backend, banco, login nem internet. Os dados são fictícios e vivem só na memória da aba (recarregar a página ou clicar em **Reiniciar** volta ao começo).

```bash
cd frontend && npm run dev      # abra http://localhost:3000/demo  (no compose, use a porta do front: /demo)
```

O painel **Roteiro** (à direita; no celular, a faixa "passo atual" no topo) conduz 8 passos, e cada um é uma tela real e clicável. O seletor no topo troca de papel (Visitante · Administração · ONG · Empresa):

| # | Papel | O que mostra |
|---|---|---|
| 1 | Visitante | Cadastro só com o CNPJ: dados vindos da Receita |
| 2 | Administração | Verificação da ONG (sem ela, nada de matches) |
| 3 | ONG | Cadastro de candidato (botão **Preencher exemplo**); autodeclarações marcadas com 🔒, só a ONG vê |
| 4 | Empresa | Publicação de vaga, inclusive afirmativa com justificativa |
| 5 | Empresa | Busca com **ranking explicável** (posição e "Por quê?", sem nota e sem o critério afirmativo) |
| 6 | ONG | Vê a nota completa e **envia** o candidato |
| 7 | Empresa | Chama para entrevista e **contrata** |
| 8 | ONG/Empresa | Relatório de impacto, que se atualiza com o que foi feito |

**Roteiro sugerido (3 minutos):** siga o Roteiro de cima a baixo clicando em *Ir para o passo N*; use **Preencher exemplo** nos passos 3 e 4; no 5, abra o *Por quê?* na empresa e depois na ONG para mostrar a diferença de visibilidade; feche no 8.

Onde está: `frontend/src/demo/` (dados e motor de pontuação simplificado, com os mesmos critérios e pesos do Score v2; `DemoApp.tsx`) e `frontend/src/app/demo/` (a rota, com `noindex` e fora do sitemap). Não altera nem depende de nenhuma tela real, exceto por reaproveitar os componentes de `components/ui.tsx`. A varredura de acessibilidade (axe) também percorre o protótipo.

## Produção: Supabase, Render e Vercel

| Peça | Onde | Observação |
|---|---|---|
| Banco (PostgreSQL + PostGIS) | **Supabase**, projeto `jaguata`, região São Paulo (`sa-east-1`) | Data API desligada: o banco só é acessado pelo backend |
| Backend (Spring Boot) | **Render**, web service Docker (`render.yaml`) | O Supabase não executa o backend Java |
| Frontend (Next.js) | **Vercel**, com `BACKEND_URL` apontando para o Render | Veja "Demonstração" abaixo |
| E-mail | Um serviço SMTP (Resend, Brevo…) | O Supabase não envia e-mail da aplicação; o Mailpit é só de desenvolvimento |

**Banco (Supabase).** Passos feitos uma vez:

1. Criar o projeto (região São Paulo, **Enable Data API desligado**, RLS automática ligada).
2. No *SQL Editor*, ativar o PostGIS no schema `extensions`: `create extension if not exists postgis with schema extensions;`. (A migration `V1` usa `CREATE EXTENSION IF NOT EXISTS`, então ela não recria.)
3. Conectar pelo **Session pooler** (porta 5432). A conexão direta do Supabase usa só IPv6, e o pooler transacional (6543) não serve ao Flyway.

Variáveis do backend (Render, em *Environment*; os segredos você preenche no painel, nunca no repositório):

| Variável | Valor |
|---|---|
| `DB_URL` | `jdbc:postgresql://aws-0-sa-east-1.pooler.supabase.com:5432/postgres?sslmode=require&currentSchema=public,extensions` |
| `DB_USER` | `postgres.<referência do projeto>` |
| `DB_PASSWORD` | a senha do banco definida na criação do projeto (**segredo**) |
| `JWT_SECRET` | gerado pelo Render (`generateValue`) |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | primeiro administrador (**segredo**) |
| `APP_BASE_URL` | endereço público do frontend (links dos e-mails) |
| `SPRING_MAIL_*`, `MAIL_FROM` | SMTP real (veja a tabela de variáveis) |

- **Baseline do Flyway:** a opção "RLS automática" do Supabase cria uma função (`rls_auto_enable`) em `public`, então o Flyway considera o schema "não vazio" e recusa migrar sem histórico (`Found non-empty schema(s) "public" but no schema history table`). O `render.yaml` define `SPRING_FLYWAY_BASELINE_ON_MIGRATE=true` e `SPRING_FLYWAY_BASELINE_VERSION=0`: o Flyway marca o histórico na versão 0 e aplica a V1 em diante. (Com a versão de baseline em `0`, nenhuma migration é pulada.)
- O `currentSchema=public,extensions` faz as funções e tipos do PostGIS (que ficam em `extensions`) serem encontrados.
- A migration `V12` liga a **Row Level Security** em todas as tabelas e retira os privilégios de `anon` e `authenticated`: se alguém ligar a Data API por engano, as tabelas continuam fechadas. O backend conecta como dono das tabelas e ignora a RLS. Tabelas criadas em migrations futuras devem repetir `ENABLE ROW LEVEL SECURITY`.
- Se a senha tiver caracteres especiais, faça o *percent-encode* dela na `DB_URL`; no Render ela vai separada em `DB_PASSWORD`, sem essa necessidade.

**Endereços de produção.** Backend: <https://jaguata-backend.onrender.com> (`/api/health`). Frontend: <https://jaguata.vercel.app>.

**E-mail (Resend + jaguata.com.br).** O Supabase e o Render não enviam e-mail da aplicação, então os links de verificação e de senha saem por SMTP do **Resend**, com o remetente `nao-responda@jaguata.com.br`:

1. No Resend, *Domains → Add Domain* `jaguata.com.br` (região São Paulo, se disponível) e copie os registros DNS que ele mostra (DKIM em `resend._domainkey`, e SPF/MX do subdomínio `send`).
2. No **Registro.br** (o DNS do domínio é o padrão do Registro.br, `a.auto.dns.br`), em *Editar zona*, adicione esses registros. O domínio nasce "estacionado para não enviar e-mail" (SPF `v=spf1 -all` e MX nulo na raiz): deixe esses como estão, porque o Resend usa o subdomínio `send` para SPF/retorno e assina o remetente por DKIM.
3. Quando o Resend marcar o domínio como *Verified*, crie uma *API key* (permissão *Sending access*) e cole em `SPRING_MAIL_PASSWORD` no Render (segredo; o `render.yaml` já traz host `smtp.resend.com`, porta 587, usuário `resend`, `AUTH` e `STARTTLS` ligados e o `MAIL_FROM`).
4. Recomenda-se publicar também um registro `DMARC` (`_dmarc`, `v=DMARC1; p=none; rua=mailto:...`) e, depois de estável, endurecer a política.

**Backend (Render).** `render.yaml` na raiz descreve o serviço (Docker, `healthCheckPath: /api/health`, `PORT` dinâmico). No Render: *New → Blueprint*, escolha este repositório e preencha as variáveis marcadas como segredo. O plano gratuito **dorme após 15 minutos sem tráfego** e tem 512 MB (o JVM é limitado por `JAVA_TOOL_OPTIONS`); em produção use um plano pago. O plano gratuito não tem região no Brasil (usamos Oregon), então o backend fala com o banco de São Paulo a uma latência maior: para produção, prefira uma região próxima (o plano `starter` permite escolher).

**Plano Free do Supabase.** 500 MB de banco e o projeto é **pausado após 1 semana sem atividade**; para produção, use o plano Pro.

## Segurança

### Autenticação e autorização
- JWT **HS256** com algoritmo fixado, `iss` obrigatório e validado, `exp` e `jti`; assinatura adulterada, `alg: none` e token de outro emissor/segredo são recusados.
- Senhas com **BCrypt (custo 12)**. Política: 10–72 caracteres, sem senhas comuns, sem repetições triviais e sem conter o e-mail. Tempo de resposta do login igualado quando o e-mail não existe.
- Autorização por papel **e por posse do recurso** (`AccessPolicy` + `@PreAuthorize`), contra acesso a dados de terceiros (IDOR).
- O token fica em cookie `httpOnly` + `SameSite=Lax` (+ `Secure` em produção): inacessível ao JavaScript da página.

### Rate limit e anti-força-bruta
| Proteção | Regra padrão | Chave |
|---|---|---|
| Login | 10 tentativas/min | IP |
| Cadastro | 5/hora | IP |
| Demais rotas da API | 120/min | usuário autenticado (mudar de IP não ajuda); sem token, IP |
| Consultas de CNPJ/CEP | 30/min | usuário autenticado; sem token, IP (evita virar proxy aberto das APIs públicas) |
| Bloqueio de conta | 5 falhas seguidas → 15 min | e-mail normalizado (exista ou não, para não vazar cadastros) |

Implementação: *token bucket* com `429` e `Retry-After`. Por padrão em memória (Caffeine, por instância). **Para várias réplicas, use Redis** (`RATE_LIMIT_STORE=redis`): o balde é atualizado por um script Lua atômico com o relógio do Redis e o contador de falhas de login também é compartilhado (senão cada réplica daria ao atacante as suas 5 tentativas). Se o Redis cair, cada instância volta ao limitador local (perde precisão, não disponibilidade). No *compose*: `docker compose --profile escala up -d` com `RATE_LIMIT_STORE=redis REDIS_HOST=redis`.

**Várias réplicas do frontend (BFF):** a renovação do refresh token não depende mais de afinidade de sessão. Se duas réplicas renovarem o mesmo token quase ao mesmo tempo, o backend aceita a segunda dentro de `REFRESH_GRACE_SEGUNDOS` (10 s) emitindo outro par na mesma família, em vez de tratar como roubo. Contrapartida: um token roubado reaproveitado dentro dessa janela ainda funciona uma vez; depois dela o reuso derruba a sessão. Se o usuário fez logout, a tolerância não se aplica.

> **IP do cliente atrás de proxy.** Por padrão o backend **ignora** `X-Forwarded-For` (`RATE_LIMIT_TRUSTED_PROXY_HOPS=0`), o único valor seguro se ele puder ser acessado diretamente, pois o cabeçalho seria forjável. Em produção, coloque um proxy reverso (Nginx, Caddy, balanceador da nuvem) na frente do frontend que **anexe** o IP real e **não exponha o frontend diretamente**; então defina `RATE_LIMIT_TRUSTED_PROXY_HOPS=1`. O backend usa a n-ésima entrada **da direita**, ignorando o que o cliente forjar à esquerda. Sem isso, atrás do BFF todos os usuários aparecem com o mesmo IP e compartilham o balde de login.

### Proteções de entrada e saída
- Corpo limitado (64 KB por padrão, inclusive requisições *chunked*) → `413`.
- Erros sem *stack trace*, SQL ou nomes de classe; erro inesperado vira `500` genérico (detalhe só no log). Mensagens de erro do Boot desativadas.
- Cabeçalhos: API com `Content-Security-Policy: default-src 'none'`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, HSTS, `nosniff`, `Cache-Control: no-store`. Frontend com **CSP por *nonce*** (gerada a cada requisição em `src/proxy.ts`: `script-src` só executa scripts marcados com o nonce da resposta + `strict-dynamic`, sem `unsafe-inline`; estilos de elemento também por nonce e só atributos `style=""`, que não executam código, ficam liberados), `Permissions-Policy`, COOP e HSTS em produção. Como cada resposta leva um nonce, as páginas são renderizadas dinamicamente.
- **BFF**: verificação de origem em requisições que mudam estado (anti-CSRF, além do `SameSite`), *allowlist* de caracteres nos caminhos do proxy (sem `..`, `%2f`…), `auth/login` bloqueado no proxy (o token nunca volta ao navegador), teto de corpo, respostas autenticadas com `no-store`.
- CORS desativado: não há consumo direto da API por outras origens.

### Infraestrutura
- Containers da aplicação como usuário **não-root**, sistema de arquivos **somente leitura**, `cap_drop: ALL` e `no-new-privileges`.
- Banco e API publicados apenas em `127.0.0.1`.
- Segredos só por variáveis de ambiente (`JWT_SECRET` é obrigatório e o *compose* se recusa a subir sem ele). Nenhum `.env` é versionado.
- `npm audit` (dependências de produção): 0 vulnerabilidades no momento da escrita.

### Antes de ir para produção
1. Gere um `JWT_SECRET` forte e único; defina `DB_PASSWORD` e as credenciais do admin.
2. Sirva por **HTTPS** atrás de um proxy reverso e ajuste `RATE_LIMIT_TRUSTED_PROXY_HOPS`.
3. Use um usuário de banco **sem privilégio de DDL** em tempo de execução (rode o Flyway com outro usuário).
4. Revise as limitações abaixo.

## Estrutura do repositório

```
backend/    API Spring Boot (domain, repository, service, controller, security, dto)
  src/main/resources/db/migration/   migrations Flyway (V1, V2)
frontend/   Next.js (app/ páginas e rotas BFF, components/, lib/)
docker-compose.yml
```

## Limitações conhecidas e próximos passos

- **Dependência de serviços públicos**: BrasilAPI e Nominatim não têm SLA; se ficarem fora do ar, o cadastro e a criação de vagas/candidatos retornam `503`. O porte reflete o que a Receita publica (declaração cadastral), não um cálculo de faturamento feito pela plataforma.
- **Precisão geográfica**: coordenadas por CEP são o ponto do CEP (ou aproximações por rua/cidade) — adequadas para raios em km, não para endereços exatos.
- **Textos legais**: Termos e Privacidade são modelos técnicos; precisam de revisão jurídica e de definição de controlador, encarregado (DPO), foro e prazos de retenção (inclusive da auditoria).
- **2FA dos administradores é opcional e sem códigos de recuperação** (veja Contas e sessões). Próximos passos: exigir 2FA para o papel ADMIN e gerar códigos de uso único.
- **Revogação entre réplicas**: com `RATE_LIMIT_STORE=redis`, logout, troca de senha e "sair de todos" valem **na hora em todas as réplicas** (a revogação vai para o Redis). Sem Redis, vale na hora só na instância que revogou e em até `SESSAO_CACHE_SEGUNDOS` (5 s) nas demais.
- **Cache de renovação do BFF** é por processo (só uma otimização: a tolerância do backend cobre as corridas entre réplicas).
- **Rate limit** é em memória por padrão; com `RATE_LIMIT_STORE=redis` é compartilhado, mas o Redis passa a ser uma peça a operar (sem persistência: reiniciá-lo zera os contadores).
- **Bloqueio de conta** permite que terceiros travem temporariamente uma conta alheia (contrapartida conhecida dessa defesa).
- **CSP**: scripts e elementos `<style>` usam nonce, mas atributos `style=""` seguem liberados (`style-src-attr 'unsafe-inline'`) porque as animações os geram; não executam código.
- **Cadastro e e-mails existentes**: cadastrar um e-mail que já tem conta responde `201` igual ao de um cadastro novo (e avisa o dono da conta por e-mail), então não dá para listar quem usa a plataforma. Continua revelando se um **CNPJ** já está cadastrado (dado público), e o tempo de resposta é igualado (as consultas à Receita/CEP ocorrem nos dois casos).
- **Relatórios de impacto** são totais por empresa/ONG; não há consolidado da plataforma nem exportação em CSV (use *Imprimir / salvar PDF*).
- **Filtro de idade** está desligado por padrão e depende de aval do jurídico (veja acima).
- **Resumo diário** roda em um único agendador por instância: com várias réplicas do backend, desligue o agendador em todas menos uma (ou use um lock) para não duplicar e-mails.
- **Atributos `style=""` na CSP**: seguem liberados (`style-src-attr 'unsafe-inline'`). Removê-los exigiria tirar as animações geradas em HTML pelo servidor, e o ganho é pequeno (atributos de estilo não executam código).
- **A logo** é uma recriação em SVG; substitua pelo arquivo vetorial oficial quando existir e rode `npm run icones`.
