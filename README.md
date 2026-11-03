# DevTrack — Sistema de Acompanhamento de Demandas de Desenvolvimento

O DevTrack centraliza as demandas de desenvolvimento de software de uma equipe, como novas funcionalidades, correções e melhorias. Em cada demanda é possível cadastrar, listar, filtrar, ver os detalhes, comentar e acompanhar o status, a prioridade, o responsável e o prazo. O dashboard resume a situação dos projetos e destaca as demandas críticas, as próximas do prazo e as atrasadas. Para calcular prazos, o sistema considera os feriados nacionais.

## Equipe — PI-II-TIME28

| Integrante | Responsabilidades na finalização |
|---|---|
| Pedro Asher Cavalheri e Silva (líder) | Script SQL (tabelas e dados iniciais) |
| Thiago Volponi Cosmo | Conexão com o Oracle, perfis e permissões |
| João Vitor Iha | Status, cancelamento e histórico |
| Breno Rogeri Miquelino | Edição, responsável, prioridade e prazo |
| Bruno Duarte Locatelli | API de feriados, Dashboard e README |

**Instituição:** PUC-Campinas · **Curso:** Engenharia de Software · **Componente:** Projeto Integrador II · **Semestre/Ano:** 2/2026
**Professora orientadora:** Profa. Dra. Renata Arantes

## Tecnologias

- **Frontend:** HTML, CSS e JavaScript (pastas `html/`, `css/` e `js/`)
- **Backend:** Node.js 24, TypeScript e Express (pasta `backend/`)
- **Banco de dados:** Oracle
- **API externa:** [BrasilAPI](https://brasilapi.com.br/), para os feriados nacionais

## Pré-requisitos

- [Node.js 24](https://nodejs.org/) ou superior
- [Git](https://git-scm.com/)
- Acesso a um banco Oracle (usuário, senha e string de conexão)
- <!-- TODO Thiago: confirmar se o driver precisa do Oracle Instant Client -->

## Instalação

```bash
git clone https://github.com/pedro-asher/PI-II-TIME28.git
cd PI-II-TIME28/backend
npm install
```

## Criação do banco

Execute o script SQL no seu usuário Oracle. Ele cria as tabelas e insere os dados iniciais.

<!-- TODO Pedro: confirmar o caminho e o nome do script -->
```sql
-- no SQL*Plus / SQLcl:
@caminho/do/script.sql
```

No SQL Developer, abra o arquivo e execute com **F5** (Executar Script).

## Configuração da conexão

Crie o arquivo `backend/.env`. Ele não vai para o Git.

<!-- TODO Thiago: conferir os nomes das variáveis em backend/src/config/env.ts -->
```env
PORT=3000
DB_USER=seu_usuario
DB_PASSWORD=sua_senha
DB_CONNECT_STRING=localhost:1521/XEPDB1
```

## Como rodar

```bash
cd backend
npm run dev     # compila e sobe o servidor com recarga automática
# ou
npm start       # compila e sobe o servidor
```

Depois, acesse **http://localhost:3000/html/login.html** e entre com um usuário cadastrado no script SQL.

## Estrutura de pastas

```
PI-II-TIME28/
├── html/, css/, js/        # telas do sistema (login, dashboard, listagem, cadastro, detalhes)
└── backend/
    ├── src/
    │   ├── routes/         # rotas da API (uma por funcionalidade)
    │   ├── repositories/   # acesso aos dados
    │   ├── types/          # tipos TypeScript
    │   └── config/         # variáveis de ambiente / conexão
    └── requests/           # requisições de teste (.http e Postman)
```

## Documentação da API

As rotas, os parâmetros, as respostas e os exemplos estão em **[backend/README.md](backend/README.md)**.
