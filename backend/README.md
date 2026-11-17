# DevTrack — Backend

Servidor do **Sistema de Acompanhamento de Demandas de Desenvolvimento** (PI-II-TIME28).
A estrutura inicial veio da **Reunião 3, item 2.2** (ambiente Node configurado e servidor
básico executando localmente). Na **Reunião 4**, o servidor passou a responder as primeiras
rotas GET e POST da API, com os dados de teste em memória. Na **Reunião 5**, as telas
passaram a consumir a API: o servidor também entrega o frontend e o login mantém o
usuário autenticado entre as telas (ver [Sessão e integração das telas](#sessão-e-integração-das-telas-reunião-5)),
e a API passou a usar o banco Oracle da equipe (ver [Banco de dados](#banco-de-dados-reunião-5)).

## Stack

| Item | Escolha | Motivo |
|---|---|---|
| Runtime | Node.js 24 LTS (Krypton) | LTS vigente em setembro/2026 |
| Linguagem | TypeScript 5 | o Documento de Visão do PI2 define Node.js com TypeScript |
| Framework HTTP | Express 5 | dependência registrada em `package.json` |
| Banco de dados | Oracle, driver `oracledb` (modo Thin) | banco do Documento de Visão; o modo Thin dispensa o Oracle Instant Client |
| Senhas | `bcryptjs` | hash com sal e custo ajustável, em JavaScript puro (instala igual em qualquer sistema) |

Confira sua versão antes de começar:

```bash
node -v    # esperado: v24.x.x
npm -v
```

Se estiver em outra versão, instale a 24 LTS pelo site do Node ou pelo nvm
(`nvm install 24 && nvm use 24`).

## Como rodar

Antes do primeiro `npm start`, crie o `backend/.env` com o acesso ao Oracle (seção
[Banco de dados](#banco-de-dados-reunião-5)).

```bash
cd backend
npm install     # instala as dependências (cria node_modules/, já ignorada pelo git)
npm start       # compila o TypeScript e sobe o servidor
```

A saída esperada:

```
[DevTrack] Oracle conectado em 172.16.12.14:1521 (SID XE)
[DevTrack] Servidor no ar em http://localhost:3000
[DevTrack] Ambiente: development | Node v24.x.x
[DevTrack] Verificação rápida: GET /, GET /api/status e GET /api/status/banco
```

Sem conexão com o Oracle, a primeira linha vira um aviso com o motivo e o servidor sobe
mesmo assim: as telas abrem, e o que depende do banco responde `503`.

Abra <http://localhost:3000> no navegador. Para encerrar, `Ctrl+C`.

**Para usar o sistema**, com o servidor no ar, abra a tela de Login:
<http://localhost:3000/html/login.html> (ou só <http://localhost:3000/html>). O próprio
servidor entrega as pastas `html/`, `css/` e `js/` da raiz do repositório, então tela e API
ficam no mesmo endereço. Entre com um dos [usuários de teste](#dados-de-teste).

### Scripts disponíveis

| Comando | O que faz |
|---|---|
| `npm start` | compila (`prestart`) e sobe o servidor |
| `npm run build` | só compila `src/` → `dist/` |
| `npm run dev` | compila e sobe com `--watch` (reinicia ao salvar) |
| `npm run clean` | apaga a pasta `dist/` |
| `npm run db:testar` | testa a conexão com o Oracle sem subir o servidor |
| `npm run senha:hash -- "Senha@2026"` | gera o hash bcrypt de uma senha, para gravar na tabela `usuarios` |

### Porta

O servidor usa **3000** por padrão. Para trocar, defina `PORT`:

```bash
PORT=4000 npm start           # Linux / macOS
$env:PORT=4000; npm start     # PowerShell (Windows)
```

Um valor inválido derruba a inicialização com mensagem explícita, em vez de
subir numa porta inesperada.

## Banco de dados (Reunião 5)

Parte da equipe na Reunião 5 (item 2.1): a API lê e grava no Oracle da equipe. As tabelas
e os dados iniciais vêm do script `sql/devtrack.sql`.

### Configuração

Copie `.env.example` para `.env` (nesta pasta) e preencha:

| Variável | Valor | Observação |
|---|---|---|
| `DB_USER` | seu usuário Oracle | o mesmo do SQL Developer |
| `DB_PASSWORD` | sua senha, entre aspas | sem aspas, tudo depois de um `#` é ignorado |
| `DB_CONNECT_STRING` | `(DESCRIPTION=(ADDRESS=(PROTOCOL=TCP)(HOST=172.16.12.14)(PORT=1521))(CONNECT_DATA=(SID=XE)))` | Oracle da PUC: servidor 172.16.12.14, porta 1521, SID XE |
| `SESSAO_SEGREDO` | opcional, 32 caracteres ou mais | ver [Sessão e integração das telas](#sessão-e-integração-das-telas-reunião-5) |
| `ORACLE_CLIENT_DIR` | opcional | só para o modo Thick (ver [Problemas comuns](#problemas-comuns)) |

O descritor completo é usado porque a conexão da PUC é por **SID** (`XE`): no formato curto
`host:porta/nome`, o node-oracledb procura um *serviço* com esse nome. No Oracle XE,
`172.16.12.14:1521/XE` costuma funcionar também, porque o serviço tem o nome do SID.
O `172.16.12.14` é um endereço da rede interna: a API só conecta com o computador na rede
da PUC. Variável definida no terminal vale mais que a do `.env` (ex.: `PORT=4000 npm start`).

### Testando a conexão

```bash
npm run db:testar
```

Exemplo de saída (a versão e os números dependem do banco):

```
[db:testar] Destino: 172.16.12.14:1521 (SID XE)
[db:testar] Usuário Oracle: seu_usuario
[db:testar] Modo do driver: Thin
[db:testar] CONECTADO — Oracle 21.3.0.0.0, usuário SEU_USUARIO, hora do banco 2026-11-17 10:00:00 -03:00
[db:testar]   usuarios    5 linha(s)
[db:testar]   projetos    3 linha(s)
[db:testar]   demandas    10 linha(s)
[db:testar]   comentarios 6 linha(s)
[db:testar]   historico   3 linha(s)
[db:testar] Tudo certo: a API pode subir com npm start.
```

Quando falha, a última linha diz o que conferir (rede, usuário e senha, SID, tabelas). Com
o servidor no ar, `GET /api/status/banco` devolve as mesmas informações em JSON — ou `503`
com o motivo —, o que serve para mostrar na apresentação que a API está ligada ao banco.

### Senhas com hash (bcrypt)

A coluna `usuarios.senha` guarda o **hash bcrypt** da senha, nunca a senha: no login,
`src/seguranca/senha.ts` refaz o cálculo com a senha digitada e compara. Os usuários de
teste continuam entrando com as senhas de [Dados de teste](#dados-de-teste). O script
`sql/devtrack.sql` já grava estes hashes; em tabelas criadas antes, com a senha em texto,
rode no SQL Developer:

```sql
UPDATE usuarios SET senha = '$2b$10$mylQJre35mifafDNnOp.VO7bUcKZkh.TlzU2C4gWiF03hm2jJDmwu' WHERE id = 1; -- Patricia@2026
UPDATE usuarios SET senha = '$2b$10$8L/4P9JWdX6WqtSPaKcoEeph/Ooe7lF0NeF3/9IDhzVHmRr.LMx2S' WHERE id = 2; -- Rafael@2026
UPDATE usuarios SET senha = '$2b$10$vtUIfWITGq9I8dR6hzhNVOQJKagvPc7eV88YGAebSn/sLmGCsbQTq' WHERE id = 3; -- Mariana@2026
UPDATE usuarios SET senha = '$2b$10$NTS2sCaOrSfXvpfcUTn2w.qCb5eWFupF/U45Ut5OZ1WZ2F1LorHva' WHERE id = 4; -- Lucas@2026
UPDATE usuarios SET senha = '$2b$10$QzULnZk.FS2cfg7sgTv33Ov8nEJaZ6OtBisk5pQB.YryvnZxmyv0u' WHERE id = 5; -- Camila@2026
COMMIT;
```

Para cadastrar outro usuário, gere o hash com `npm run senha:hash -- "Nova@2026"` e use-o no
`INSERT`. Cada execução gera um hash diferente para a mesma senha (o sal é aleatório), e
todos funcionam. Usuário com a senha ainda em texto puro não consegue entrar (`401`): o
terminal do servidor avisa qual é, e o `npm run db:testar` também aponta.

### Como os repositórios usam o banco

`src/config/database.ts` cria, na subida do servidor, o **pool padrão** do node-oracledb
(até 4 conexões, fechadas depois de 60 s paradas). Cada função de `src/repositories/` pega
uma conexão emprestada, executa o SQL e a devolve. Há dois jeitos, e os dois usam o mesmo pool:

```ts
// 1) Atalho consultar(): devolve a conexão sozinho e traz as linhas como objetos.
import { consultar } from '../config/database.js';

const { rows } = await consultar<Projeto>(
  'SELECT id AS "id", nome AS "nome" FROM projetos WHERE id = :id',
  { id }
);

// 2) Direto pelo driver, para vários comandos na mesma transação.
import oracledb from 'oracledb';

const conexao = await oracledb.getConnection(); // sem argumentos = pool padrão
try {
  await conexao.execute('UPDATE demandas SET status = :status WHERE id = :id', { status, id });
  await conexao.execute('INSERT INTO historico (demanda_id, ...) VALUES (:id, ...)', { id /* ... */ });
  await conexao.commit();
} finally {
  await conexao.close(); // devolve ao pool, mesmo se der erro
}
```

Cuidados que valem para todo repositório:

- **Valores sempre como parâmetro** (`:id`, `:email`), nunca concatenados no SQL: evita
  SQL injection e problema com aspas dentro do texto.
- **Apelido entre aspas** (`nome AS "nome"`) para a coluna voltar com o nome do campo do
  tipo TypeScript; sem aspas, o Oracle devolve em maiúsculas (`NOME`).
- **`consultar()` grava na hora** (`autoCommit`). Pelo driver direto, sem `commit()`, a
  alteração é desfeita quando a conexão volta ao pool.
- `DATE` e `TIMESTAMP` chegam como `Date` do JavaScript: converta com `toISOString()` ou
  formate no próprio SQL com `TO_CHAR(..., 'YYYY-MM-DD')`.
- `Number('abc')` vira `NaN`, e o Oracle recusa `NaN` como parâmetro: valide o id antes da
  consulta (como faz `buscarUsuarioPorId`).
- Com `noUncheckedIndexedAccess` ligado no `tsconfig.json`, `rows[0]` tem tipo
  `T | undefined`: confira se veio linha antes de usar.
- Erro de conexão (Oracle fora do ar, fora da rede da PUC) chega ao `app.ts`, que responde
  `503` com uma mensagem para a tela. Não precisa tratar isso em cada rota.

### Problemas comuns

| Mensagem | O que fazer |
|---|---|
| `NJS-503`, `NJS-510` ou `NJS-511` (não foi possível alcançar o Oracle) | conectar o computador à rede da PUC; conferir host e porta no `DB_CONNECT_STRING` |
| `ORA-01017` (usuário ou senha recusados) | conferir `DB_USER` e `DB_PASSWORD`; senha com `#` ou espaço fica entre aspas |
| `ORA-12505` (SID não reconhecido) | conferir o `(CONNECT_DATA=(SID=XE))` do `DB_CONNECT_STRING` |
| `ORA-00942` (tabela não encontrada) | rodar `sql/devtrack.sql` no mesmo usuário do `.env` |
| `NJS-116` ou `NJS-138` (o Oracle recusou o modo Thin) | instalar o [Oracle Instant Client](https://www.oracle.com/database/technologies/instant-client/downloads.html) e informar a pasta em `ORACLE_CLIENT_DIR` (modo Thick) |
| login sempre `401` com a senha certa | a senha no banco ainda está em texto: rodar o `UPDATE` de [Senhas com hash](#senhas-com-hash-bcrypt) |

## Rotas

| Método | Rota | Resposta |
|---|---|---|
| GET | `/` | identificação do sistema, ambiente, porta, versão do Node e horário de início |
| GET | `/api/status` | health check: `status`, tempo no ar e horário |
| GET | `/api/status/banco` | conexão com o Oracle: versão, usuário, hora do banco e linhas por tabela (`503` sem banco) |
| POST | `/login` | confere e-mail e senha e devolve o usuário com o perfil (sem a senha) e o token de sessão |
| GET | `/sessao` | confere o token (`Authorization: Bearer <token>`) e devolve quem está logado |
| GET | `/usuarios` | lista os usuários pré-cadastrados, sem a senha (filtro opcional `?perfil=`) |
| GET | `/demandas/:id` | todos os dados de uma demanda, com o nome do projeto e do responsável |
| GET | `/demandas/:id/comentarios` | comentários da demanda |
| POST | `/demandas/:id/comentarios` | registra um comentário (data e hora colocadas pelo servidor) |
| GET | `/feriados` | feriados nacionais do ano (`?ano=`, padrão: ano atual), via BrasilAPI |
| GET | `/feriados/verificar` | diz se a data (`?data=AAAA-MM-DD`) é feriado, fim de semana ou dia útil |
| GET | `/html/*`, `/css/*`, `/js/*` | arquivos das telas (frontend) |
| — | qualquer outra | `404` em JSON |

Exemplo de `GET /`:

```json
{
  "sistema": "DevTrack — Sistema de Acompanhamento de Demandas",
  "equipe": "PI-II-TIME28",
  "disciplina": "Projeto Integrador II — Engenharia de Software — PUC-Campinas",
  "status": "servidor em execução",
  "ambiente": "development",
  "porta": 3000,
  "node": "v24.13.0",
  "iniciadoEm": "2026-09-22T03:37:37.177Z"
}
```

### POST /login

Rota da tela de Login (Aluno 1). Corpo da requisição em JSON:

```json
{ "email": "lucas.ferreira@puccampinas.edu.br", "senha": "Lucas@2026" }
```

| Situação | Código | Corpo da resposta |
|---|---|---|
| credenciais corretas | `200` | `{ "mensagem": "Login realizado com sucesso.", "token": "eyJpZCI6NCwi...", "expiraEm": "2026-11-03T08:50:11.447Z", "usuario": { "id": 4, "nome": "Lucas Ferreira", "email": "lucas.ferreira@puccampinas.edu.br", "perfil": "Membro da Equipe" } }` |
| campo obrigatório ausente | `400` | `{ "erro": "Campo obrigatório ausente: senha.", "campos": ["senha"] }` |
| corpo ausente, tipo errado, e-mail ou JSON malformado | `400` | `{ "erro": "E-mail em formato inválido.", "campos": ["email"] }` (a mensagem diz o problema) |
| e-mail não cadastrado ou senha errada | `401` | `{ "erro": "E-mail ou senha inválidos." }` |
| outro método (ex.: `GET /login`) | `405` | `{ "erro": "Método não permitido. Use POST /login." }` |
| banco de dados fora do ar | `503` | `{ "erro": "Banco de dados indisponível no momento. Tente novamente em instantes." }` |

A senha nunca volta na resposta. O e-mail é comparado sem espaços nas pontas e sem
diferenciar maiúsculas; a senha, exatamente como foi digitada. O `401` usa a mesma
mensagem para e-mail inexistente e senha errada, para a API não revelar quais e-mails
estão cadastrados. O `token` vale 8 horas e é o que mantém o usuário autenticado nas
outras telas (seção seguinte).

### GET /sessao

Usada pelas telas ao abrir, para confirmar que a sessão guardada no navegador ainda vale.
Cabeçalho `Authorization: Bearer <token>` (o `token` do `POST /login`).

| Situação | Código | Corpo da resposta |
|---|---|---|
| token válido | `200` | `{ "usuario": { "id": 4, "nome": "Lucas Ferreira", "email": "...", "perfil": "Membro da Equipe" } }` |
| sem token | `401` | `{ "erro": "Faça login para continuar." }` |
| token adulterado, vencido ou de usuário removido | `401` | `{ "erro": "Sessão inválida ou expirada. Faça login novamente." }` |

### GET /usuarios

Lista os usuários pré-cadastrados em ordem alfabética, **sem a senha**, no formato
`{ "total": 5, "usuarios": [ ... ] }`.

Filtro opcional por perfil, que não diferencia maiúsculas nem acentos
(`?perfil=lider de projeto` também vale). Exemplo de `GET /usuarios?perfil=Líder de Projeto`:

```json
{
  "total": 2,
  "perfil": "Líder de Projeto",
  "usuarios": [
    { "id": 3, "nome": "Mariana Alves", "email": "mariana.alves@puccampinas.edu.br", "perfil": "Líder de Projeto" },
    { "id": 2, "nome": "Rafael Martins", "email": "rafael.martins@puccampinas.edu.br", "perfil": "Líder de Projeto" }
  ]
}
```

Perfil inexistente (ex.: `?perfil=Estagiário`) responde `400` com a lista `perfisValidos`.

### GET /feriados e GET /feriados/verificar

Bruno. Feriados nacionais buscados na [BrasilAPI](https://brasilapi.com.br/). O resultado de cada ano fica em cache na memória do servidor.

**GET /feriados?ano=2026**: lista os feriados do ano. Sem `ano`, usa o ano atual.

| Status | Quando |
|---|---|
| 200 | `[{ "data": "2026-11-20", "nome": "Dia da Consciência Negra", "tipo": "national" }, ...]` |
| 400 | ano não é inteiro de 4 dígitos, está fora de 1900–2199 ou foi repetido |
| 502 | BrasilAPI fora do ar e o ano ainda não está no cache |

**GET /feriados/verificar?data=2026-11-20**: diz se a data é dia útil.

| Status | Quando |
|---|---|
| 200 | `{ "data": "2026-11-20", "feriado": true, "nome": "Dia da Consciência Negra", "fimDeSemana": false, "diaUtil": false }` |
| 400 | data ausente, fora do formato AAAA-MM-DD ou inexistente (ex.: 2026-02-30) |
| 502 | BrasilAPI fora do ar |

Testes: `requests/feriados.http`.
## Sessão e integração das telas (Reunião 5)

Parte do Aluno 1: a tela de Login envia e-mail e senha para `POST /login` e o sistema
mantém o usuário autenticado ao navegar.

**Como funciona**

1. `js/login.js` valida os campos (Reunião 3) e envia para `POST /login`. Os erros da API
   aparecem na tela: `400` na linha do campo indicado em `campos`, `401` no alerta do
   cartão, servidor fora do ar no mesmo alerta.
2. No `200`, a resposta (token + usuário) fica guardada no navegador e a tela abre o
   Dashboard — ou a tela que a pessoa tentou abrir antes de entrar (`?retorno=`).
3. `js/sessao.js`, incluído no `<head>` de **todas** as telas, faz o resto: sem sessão,
   volta para o Login; com sessão, mostra o usuário e o perfil no cabeçalho, liga o
   **Sair** e confere o token em `GET /sessao`. Token vencido ou inválido → volta ao Login
   com o aviso "Sua sessão expirou".

O token é assinado com HMAC-SHA256 (`src/seguranca/token.ts`, sem biblioteca externa):
alterar o id ou a validade no navegador invalida a assinatura. O segredo vem da variável
`SESSAO_SEGREDO` (mínimo 32 caracteres); sem ela, o servidor sorteia um ao subir, e
reiniciar o servidor encerra as sessões abertas.

**Para as outras telas (Alunos 2 a 5)** — chamar a API pelo `DevTrack.api()`, que já
monta o endereço, envia o token e transforma qualquer resposta de erro em uma mensagem
para exibir ao usuário:

```js
DevTrack.api('/demandas?status=Aberta')
  .then(function (dados) { /* desenhar a tela com dados.demandas */ })
  .catch(function (erro) { mostrarMensagem(erro.mensagem); }); // 400, 403, 404, servidor fora...

DevTrack.api('/demandas', { metodo: 'POST', corpo: { titulo: '...' } });

DevTrack.sessao.usuario(); // { id, nome, email, perfil } de quem está logado
```

O perfil também fica em `<html data-perfil="administrador | lider-de-projeto | membro-da-equipe">`,
útil para esconder botões que o perfil não pode usar.

No backend, as rotas que precisam saber **quem** fez a ação (permissões, histórico de
alterações) usam os middlewares de `src/seguranca/autenticacao.ts`:

```ts
import { exigirLogin, exigirPerfil, usuarioLogado } from '../seguranca/autenticacao.js';

rotas.patch('/demandas/:id', exigirLogin, exigirPerfil('Administrador', 'Líder de Projeto'),
  async (req, res) => {
    const quemAlterou = usuarioLogado(res); // { id, nome, email, perfil }
  });
```

`exigirLogin` responde `401` sem token válido; `exigirPerfil` responde `403` quando o perfil
não tem permissão. As rotas atuais continuam abertas; cada responsável liga a proteção na
sua rota.

**Abrindo as telas de outro jeito.** Pelo servidor (`http://localhost:3000/html/...`) é o
caminho recomendado. Pelo Live Server do VS Code (porta 5500) ou abrindo o arquivo direto
também funciona: a API fica em `http://localhost:3000` e libera o CORS só para origens
locais (`src/seguranca/cors.ts`). Para outro endereço de API, defina
`window.DEVTRACK_API_URL` antes de carregar `js/sessao.js`.

## Dados de teste

Ficam no Oracle e são criados pelo script `sql/devtrack.sql`: projetos, demandas,
comentários, histórico e os usuários abaixo, um ou mais de cada perfil. Para entrar no sistema:

| id | Nome | E-mail | Senha | Perfil |
|---|---|---|---|---|
| 1 | Patrícia Nogueira | patricia.nogueira@puccampinas.edu.br | `Patricia@2026` | Administrador |
| 2 | Rafael Martins | rafael.martins@puccampinas.edu.br | `Rafael@2026` | Líder de Projeto |
| 3 | Mariana Alves | mariana.alves@puccampinas.edu.br | `Mariana@2026` | Líder de Projeto |
| 4 | Lucas Ferreira | lucas.ferreira@puccampinas.edu.br | `Lucas@2026` | Membro da Equipe |
| 5 | Camila Rodrigues | camila.rodrigues@puccampinas.edu.br | `Camila@2026` | Membro da Equipe |

No banco, a coluna `senha` guarda o hash bcrypt dessas senhas (ver
[Senhas com hash](#senhas-com-hash-bcrypt)). As senhas seguem a regra da tela de Login.

As rotas não leem os dados direto: pedem às funções de `src/repositories/` (para usuários:
`listarUsuarios`, `buscarUsuarioPorEmail` e `buscarUsuarioPorId`, que já consultam o
Oracle). Os repositórios que ainda leem os arrays de `src/data/` passam para o banco do
mesmo jeito: muda só o corpo das funções, e as rotas continuam iguais.

## Testando as rotas

As rotas GET abrem direto no navegador (ex.: <http://localhost:3000/usuarios>). Para as
POST, use uma ferramenta de requisições. A pasta `requests/` tem as coleções prontas, com
situações válidas e de erro:

| Coleção | Rotas |
|---|---|
| `requests/aluno1-login-usuarios.postman_collection.json` | `POST /login`, `GET /sessao`, `GET /usuarios` |
| `requests/aluno5-detalhes-comentarios.postman_collection.json` | `GET /demandas/:id`, `GET` e `POST /demandas/:id/comentarios` |

Importe no **Postman** (*Import*), no **Insomnia** (*Import → From File*) ou no
**Thunder Client** (*Collections → Import*, formato Postman). A variável `baseUrl` aponta
para `http://localhost:3000`. No Postman, *Run collection* executa todas e confere o
código HTTP de cada uma. Sem instalar nada, pelo terminal (com o servidor no ar):

```bash
npx newman run requests/aluno1-login-usuarios.postman_collection.json
```

Ou uma requisição avulsa:

```bash
curl -X POST http://localhost:3000/login -H "Content-Type: application/json" -d '{"email":"lucas.ferreira@puccampinas.edu.br","senha":"Lucas@2026"}'
```

```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:3000/login -ContentType 'application/json' -Body '{"email":"lucas.ferreira@puccampinas.edu.br","senha":"Lucas@2026"}'
```

## Organização dos arquivos

```
backend/
├── package.json            dependências, scripts e versão mínima do Node
├── tsconfig.json           configuração do compilador TypeScript (strict ligado)
├── README.md               este arquivo
├── .env.example            modelo do .env (acesso ao Oracle); o .env não vai para o Git
├── requests/               coleções de requisições para testar as rotas
├── sql/devtrack.sql        criação das tabelas e dados iniciais no Oracle
└── src/
    ├── server.ts           ponto de entrada: conecta ao Oracle e sobe o servidor na porta
    ├── app.ts              monta e configura o Express (rotas, 404, erros, 503 do banco)
    ├── config/env.ts       lê o .env e valida PORT, NODE_ENV e o acesso ao banco
    ├── config/database.ts  pool de conexões do Oracle, consultar() e diagnóstico
    ├── types/              tipos compartilhados (ex.: usuario.ts)
    ├── data/               dados de teste em memória que ainda não foram para o banco
    ├── repositories/       acesso aos dados (SQL no Oracle)
    ├── seguranca/          token de sessão, senha com bcrypt, middlewares de login/perfil e CORS
    ├── scripts/            npm run db:testar e npm run senha:hash
    └── routes/
        ├── index.routes.ts rotas de verificação + registro das rotas de cada tela
        ├── login.routes.ts POST /login e GET /sessao
        └── usuarios.routes.ts  GET /usuarios
```

`app.ts` é separado de `server.ts` de propósito: dá para importar a aplicação
em testes automatizados sem abrir nenhuma porta.

`dist/` e `node_modules/` são gerados e **não** vão para o repositório — o
`.gitignore` na raiz cuida disso.

## Próximas etapas

- Levar para o Oracle os repositórios que ainda leem `src/data/`, seguindo
  [Como os repositórios usam o banco](#como-os-repositórios-usam-o-banco); depois disso,
  `src/data/` pode ser apagada.
- Ligar `exigirLogin`/`exigirPerfil` nas rotas de alteração de demandas, conforme as
  permissões de cada perfil do Documento de Visão.
