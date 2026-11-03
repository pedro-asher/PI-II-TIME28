# DevTrack — Backend

Servidor do **Sistema de Acompanhamento de Demandas de Desenvolvimento** (PI-II-TIME28).
A estrutura inicial veio da **Reunião 3, item 2.2** (ambiente Node configurado e servidor
básico executando localmente). Na **Reunião 4**, o servidor passou a responder as primeiras
rotas GET e POST da API, com os dados de teste em memória.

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
| POST | `/login` | confere e-mail e senha e devolve o usuário com o perfil, sem a senha |
| GET | `/usuarios` | lista os usuários pré-cadastrados, sem a senha (filtro opcional `?perfil=`) |
| GET | `/demandas/:id` | todos os dados de uma demanda, com o nome do projeto e do responsável |
| GET | `/demandas/:id/comentarios` | comentários da demanda |
| POST | `/demandas/:id/comentarios` | registra um comentário (data e hora colocadas pelo servidor) |
| GET | `/feriados` | feriados nacionais do ano (`?ano=`, padrão: ano atual), via BrasilAPI |
| GET | `/feriados/verificar` | diz se a data (`?data=AAAA-MM-DD`) é feriado, fim de semana ou dia útil |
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
| credenciais corretas | `200` | `{ "mensagem": "Login realizado com sucesso.", "usuario": { "id": 4, "nome": "Lucas Ferreira", "email": "lucas.ferreira@puccampinas.edu.br", "perfil": "Membro da Equipe" } }` |
| campo obrigatório ausente | `400` | `{ "erro": "Campo obrigatório ausente: senha.", "campos": ["senha"] }` |
| corpo ausente, tipo errado, e-mail ou JSON malformado | `400` | `{ "erro": "E-mail em formato inválido.", "campos": ["email"] }` (a mensagem diz o problema) |
| e-mail não cadastrado ou senha errada | `401` | `{ "erro": "E-mail ou senha inválidos." }` |
| outro método (ex.: `GET /login`) | `405` | `{ "erro": "Método não permitido. Use POST /login." }` |

A senha nunca volta na resposta. O e-mail é comparado sem espaços nas pontas e sem
diferenciar maiúsculas; a senha, exatamente como foi digitada. O `401` usa a mesma
mensagem para e-mail inexistente e senha errada, para a API não revelar quais e-mails
estão cadastrados. Nesta etapa não há token nem sessão: o controle de permissões por
perfil vem nas próximas.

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
| `requests/aluno1-login-usuarios.postman_collection.json` | `POST /login`, `GET /usuarios` |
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
    └── routes/
        ├── index.routes.ts rotas de verificação + registro das rotas de cada tela
        ├── login.routes.ts POST /login
        └── usuarios.routes.ts  GET /usuarios
```

`app.ts` é separado de `server.ts` de propósito: dá para importar a aplicação
em testes automatizados sem abrir nenhuma porta.

`dist/` e `node_modules/` são gerados e **não** vão para o repositório — o
`.gitignore` na raiz cuida disso.

## Próximas etapas

- Ligar a tela de Login ao `POST /login` (hoje o envio ainda é simulado em `js/login.js`).
- CORS, quando o frontend passar a chamar a API do navegador.
- Banco de dados relacional no lugar dos dados em memória (troca só `repositories/`),
  com a senha guardada como hash.
- Token ou sessão após o login e controle de permissões por perfil.
