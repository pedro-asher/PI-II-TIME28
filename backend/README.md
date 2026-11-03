# DevTrack — Backend

Servidor do **Sistema de Acompanhamento de Demandas de Desenvolvimento** (PI-II-TIME28).
A estrutura inicial veio da **Reunião 3, item 2.2** (ambiente Node configurado e servidor
básico executando localmente). Na **Reunião 4**, o servidor passou a responder as primeiras
rotas GET e POST da API, com os dados de teste em memória. Na **Reunião 5**, as telas
passaram a consumir a API: o servidor também entrega o frontend e o login mantém o
usuário autenticado entre as telas (ver [Sessão e integração das telas](#sessão-e-integração-das-telas-reunião-5)).

## Stack

| Item | Escolha | Motivo |
|---|---|---|
| Runtime | Node.js 24 LTS (Krypton) | LTS vigente em setembro/2026 |
| Linguagem | TypeScript 5 | o Documento de Visão do PI2 define Node.js com TypeScript |
| Framework HTTP | Express 5 | dependência registrada em `package.json` |

Confira sua versão antes de começar:

```bash
node -v    # esperado: v24.x.x
npm -v
```

Se estiver em outra versão, instale a 24 LTS pelo site do Node ou pelo nvm
(`nvm install 24 && nvm use 24`).

## Como rodar

```bash
cd backend
npm install     # instala as dependências (cria node_modules/, já ignorada pelo git)
npm start       # compila o TypeScript e sobe o servidor
```

A saída esperada:

```
[DevTrack] Servidor no ar em http://localhost:3000
[DevTrack] Ambiente: development | Node v24.x.x
[DevTrack] Verificação rápida: GET / e GET /api/status
```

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

### Porta

O servidor usa **3000** por padrão. Para trocar, defina `PORT`:

```bash
PORT=4000 npm start           # Linux / macOS
$env:PORT=4000; npm start     # PowerShell (Windows)
```

Um valor inválido derruba a inicialização com mensagem explícita, em vez de
subir numa porta inesperada.

## Rotas

| Método | Rota | Resposta |
|---|---|---|
| GET | `/` | identificação do sistema, ambiente, porta, versão do Node e horário de início |
| GET | `/api/status` | health check: `status`, tempo no ar e horário |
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

Ficam em memória, em `src/data/` (um arquivo por entidade), e voltam ao estado inicial
sempre que o servidor reinicia. Usuários, em `src/data/usuarios.ts`:

| id | Nome | E-mail | Senha | Perfil |
|---|---|---|---|---|
| 1 | Patrícia Nogueira | patricia.nogueira@puccampinas.edu.br | `Patricia@2026` | Administrador |
| 2 | Rafael Martins | rafael.martins@puccampinas.edu.br | `Rafael@2026` | Líder de Projeto |
| 3 | Mariana Alves | mariana.alves@puccampinas.edu.br | `Mariana@2026` | Líder de Projeto |
| 4 | Lucas Ferreira | lucas.ferreira@puccampinas.edu.br | `Lucas@2026` | Membro da Equipe |
| 5 | Camila Rodrigues | camila.rodrigues@puccampinas.edu.br | `Camila@2026` | Membro da Equipe |

Os nomes são os responsáveis que já aparecem nas telas de Listagem e Dashboard; os dados
de demandas e comentários devem referenciar estes ids. As senhas seguem a regra da tela
de Login, então os mesmos usuários servem quando a tela for ligada à API.

As rotas não leem os arrays direto: pedem os dados às funções de `src/repositories/`
(para usuários: `listarUsuarios`, `buscarUsuarioPorEmail` e `buscarUsuarioPorId`). Quando
o banco de dados entrar, muda só essa camada e as rotas continuam iguais.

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
├── requests/               coleções de requisições para testar as rotas
└── src/
    ├── server.ts           ponto de entrada: sobe o servidor na porta
    ├── app.ts              monta e configura o Express (rotas, 404, erros)
    ├── config/env.ts       lê e valida PORT e NODE_ENV
    ├── types/              tipos compartilhados (ex.: usuario.ts)
    ├── data/               dados de teste em memória (ex.: usuarios.ts)
    ├── repositories/       acesso aos dados: é a camada que o banco vai substituir
    ├── seguranca/          token de sessão, middlewares de login/perfil e CORS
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

- Banco de dados relacional no lugar dos dados em memória (troca só `repositories/`),
  com a senha guardada como hash.
- Ligar `exigirLogin`/`exigirPerfil` nas rotas de alteração de demandas, conforme as
  permissões de cada perfil do Documento de Visão.
