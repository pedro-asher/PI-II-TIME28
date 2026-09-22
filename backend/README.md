# DevTrack — Backend

Servidor do **Sistema de Acompanhamento de Demandas de Desenvolvimento** (PI-II-TIME28).
Esta é a estrutura inicial pedida na **Reunião 3, item 2.2**: ambiente Node configurado
e servidor básico executando localmente.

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

## Organização dos arquivos

```
backend/
├── package.json            dependências, scripts e versão mínima do Node
├── tsconfig.json           configuração do compilador TypeScript (strict ligado)
├── README.md               este arquivo
└── src/
    ├── server.ts           ponto de entrada: sobe o servidor na porta
    ├── app.ts              monta e configura o Express (rotas, 404, erros)
    ├── config/env.ts       lê e valida PORT e NODE_ENV
    └── routes/
        └── index.routes.ts rotas de verificação do servidor
```

`app.ts` é separado de `server.ts` de propósito: dá para importar a aplicação
em testes automatizados sem abrir nenhuma porta.

`dist/` e `node_modules/` são gerados e **não** vão para o repositório — o
`.gitignore` na raiz cuida disso.

## Próximas etapas

- Rotas de autenticação, para a tela de Login deixar de simular o envio.
- CORS, quando o frontend passar a chamar a API do navegador.
- Persistência das demandas.
