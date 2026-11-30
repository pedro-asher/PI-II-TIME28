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
- Acesso a um banco Oracle (usuário, senha e string de conexão) — o da PUC só responde
  com a VPN da PUC (FortiClient) conectada, inclusive no Wi-Fi da PUC
- Não é preciso instalar o Oracle Instant Client: o driver `oracledb` roda no modo Thin
  (exceções em [backend/README.md](backend/README.md#problemas-comuns))

## Instalação

```bash
git clone https://github.com/pedro-asher/PI-II-TIME28.git
cd PI-II-TIME28/backend
npm install
```

## Criação do banco

Execute o script SQL no seu usuário Oracle. Ele cria as tabelas e insere os dados iniciais.

```sql
-- no SQL*Plus / SQLcl, a partir da pasta raiz do repositório:
@backend/sql/devtrack.sql
```

No SQL Developer, abra o arquivo `backend/sql/devtrack.sql` e execute com **F5** (Executar Script).

## Configuração da conexão

Copie o modelo `backend/.env.example` para `backend/.env` e preencha com o seu usuário
Oracle. O `.env` não vai para o Git.

```env
PORT=3000
DB_USER=seu_usuario
DB_PASSWORD="sua_senha"
DB_CONNECT_STRING=(DESCRIPTION=(ADDRESS=(PROTOCOL=TCP)(HOST=172.16.12.14)(PORT=1521))(CONNECT_DATA=(SID=XE)))
```

- `DB_CONNECT_STRING` aponta para o Oracle da PUC: servidor `172.16.12.14`, porta `1521`,
  SID `XE`. É um endereço da rede interna da PUC, então só conecta com a VPN da PUC
  (FortiClient) ligada, inclusive no Wi-Fi da PUC.
- Deixe a senha entre aspas: sem elas, tudo o que vem depois de um `#` é ignorado.

Para conferir a conexão sem subir o servidor:

```bash
cd backend
npm run db:testar
```

Ele mostra a versão do Oracle, o usuário conectado e quantas linhas cada tabela tem, ou
explica o motivo da falha (rede, usuário e senha, SID, tabelas faltando).

## Como rodar

```bash
cd backend
npm run dev     # compila e sobe o servidor com recarga automática
# ou
npm start       # compila e sobe o servidor
```

Depois, acesse **http://localhost:3000/html/login.html** e entre com um dos usuários de teste abaixo.
Com o servidor no ar, **http://localhost:3000/api/status/banco** confirma a conexão com o Oracle.

### Usuários de teste

Criados pelo script `backend/sql/devtrack.sql`, um ou mais de cada perfil:

- **Administrador:** patricia.nogueira@puccampinas.edu.br — senha `Patricia@2026`
- **Líder de Projeto:** rafael.martins@puccampinas.edu.br — senha `Rafael@2026`
- **Membro da Equipe:** lucas.ferreira@puccampinas.edu.br — senha `Lucas@2026`

A lista completa, com os 5 usuários, está em [backend/README.md](backend/README.md#dados-de-teste).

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
