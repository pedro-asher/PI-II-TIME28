/* ==========================================================================
   Autor: Thiago V Cosmo
   Arquivo: backend/src/config/database.ts
   Projeto: DevTrack | PI-II-TIME28
   Objetivo: conexão da API com o Oracle (Reunião 5, item 2.1 — "conectar a
   API ao banco de dados relacional da equipe (Oracle)").

   Como funciona:
   1. Na subida do servidor, server.ts chama iniciarBanco(): ela cria o pool
      de conexões PADRÃO do node-oracledb com os dados do backend/.env e
      confere se o Oracle responde.
   2. Cada função de repositories/ pega uma conexão emprestada do pool,
      executa o SQL e devolve a conexão no finally. Dá para fazer isso com
      consultar() (abaixo) ou direto com oracledb.getConnection() — sem
      argumentos, ele já usa o pool padrão.
   3. No Ctrl+C, server.ts chama encerrarBanco() e o pool é fechado, sem
      deixar sessões abertas no Oracle.

   Por que pool: abrir uma conexão no Oracle custa caro (rede +
   autenticação). O pool mantém poucas conexões abertas e as reaproveita
   entre as requisições.

   Driver: node-oracledb no modo Thin, que fala direto com o Oracle sem
   instalar o Oracle Instant Client. O modo Thin exige Oracle 12.1 ou mais
   novo (o script SQL já usa IDENTITY, que é do 12c). Se o servidor recusar
   o modo Thin (erros NJS-116 ou NJS-138), instale o Instant Client e
   informe a pasta em ORACLE_CLIENT_DIR: o driver passa para o modo Thick.
   ========================================================================== */

import oracledb from 'oracledb';
import { ambiente } from './env.js';

/** Tabelas criadas por backend/sql/devtrack.sql (usadas no diagnóstico). */
export const TABELAS = ['usuarios', 'projetos', 'demandas', 'comentarios', 'historico'] as const;

/**
 * Tamanho e tempos do pool. Valores pequenos de propósito: o Oracle da PUC é
 * compartilhado e cada integrante sobe a própria API apontando para ele.
 */
const CONFIGURACAO_POOL = {
  poolMin: 0,                  // nenhuma sessão presa enquanto ninguém usa a API
  poolMax: 4,                  // no máximo 4 sessões abertas por API em execução
  poolIncrement: 1,
  poolTimeout: 60,             // conexão parada há 60 s é fechada
  queueTimeout: 20000,         // requisição espera até 20 s por uma conexão livre
  transportConnectTimeout: 10  // servidor inalcançável: desiste em 10 s (padrão: 20)
};

/** Falta variável no .env: não adianta nem tentar conectar. */
export class ErroConfiguracaoBanco extends Error {}

/** Por que não há pool (aparece quando uma rota tenta usar o banco sem ele). */
let motivoSemPool = 'o servidor não chamou iniciarBanco()';

/** Código do erro do node-oracledb: 'ORA-01017', 'NJS-503', 'DPI-1047'... */
export function codigoDoErro(erro: unknown): string | undefined {
  if (typeof erro === 'object' && erro !== null && 'code' in erro && typeof erro.code === 'string') {
    return erro.code;
  }
  return undefined;
}

/**
 * Erros que significam "banco fora de alcance" (e não um SQL errado):
 * rede, servidor parado, pool não criado, usuário/senha recusados, conta
 * bloqueada. O app.ts responde 503 para eles.
 */
const FALHAS_DE_CONEXAO = /^(NJS-(040|047|064|065|116|138|5\d\d)|DPI-\d+|ORA-(01017|03113|03114|03135|12\d{3}|28000|28001))$/;

export function ehFalhaDeConexao(erro: unknown): boolean {
  const codigo = codigoDoErro(erro);
  return codigo !== undefined && FALHAS_DE_CONEXAO.test(codigo);
}

/**
 * Destino da conexão para as mensagens, sem expor usuário e senha.
 * Ex.: "172.16.12.14:1521 (SID XE)" a partir do descritor do .env.
 */
export function descreverDestino(): string {
  const texto = ambiente.banco.stringConexao;
  if (texto === undefined) {
    return '(DB_CONNECT_STRING vazio)';
  }
  if (!texto.startsWith('(')) {
    return texto; // Easy Connect: host:porta/serviço
  }
  const host = /HOST\s*=\s*([^)\s]+)/i.exec(texto)?.[1] ?? '?';
  const porta = /PORT\s*=\s*(\d+)/i.exec(texto)?.[1] ?? '1521';
  const sid = /\(SID\s*=\s*([^)\s]+)/i.exec(texto)?.[1];
  const servico = /SERVICE_NAME\s*=\s*([^)\s]+)/i.exec(texto)?.[1];
  const alvo = sid !== undefined ? ' (SID ' + sid + ')' : servico !== undefined ? ' (serviço ' + servico + ')' : '';
  return host + ':' + porta + alvo;
}

/**
 * Traduz o erro do driver em uma frase que diz o que conferir. Usada no
 * terminal (subida do servidor e npm run db:testar) e em GET /api/status/banco.
 */
export function explicarErroBanco(erro: unknown): string {
  if (erro instanceof ErroConfiguracaoBanco) {
    return erro.message;
  }

  const codigo = codigoDoErro(erro) ?? '';
  // Só a primeira linha: as seguintes do driver trazem detalhes internos.
  const mensagem = erro instanceof Error ? (erro.message.split('\n')[0] ?? erro.message) : String(erro);
  const destino = descreverDestino();

  if (codigo === 'ORA-01017') {
    return 'usuário ou senha do Oracle recusados (ORA-01017). Confira DB_USER e DB_PASSWORD no ' +
      'backend/.env — senha com # ou espaço precisa ficar entre aspas.';
  }
  if (codigo === 'ORA-28000') {
    return 'a conta do Oracle está bloqueada (ORA-28000). Peça o desbloqueio a quem administra o banco.';
  }
  if (codigo === 'ORA-28001') {
    return 'a senha do Oracle expirou (ORA-28001). Troque a senha no SQL Developer e atualize o .env.';
  }
  if (codigo === 'ORA-12505' || codigo === 'ORA-12514') {
    return 'o servidor ' + destino + ' respondeu, mas não reconhece o SID/serviço informado (' +
      codigo + '). Confira o CONNECT_DATA do DB_CONNECT_STRING.';
  }
  if (/^NJS-(500|501|503|510|511|521)$/.test(codigo) || codigo === 'ORA-12541') {
    // 10.x, 172.16-31.x e 192.168.x só existem dentro de uma rede local.
    const redeInterna = /^(10\.|172\.(1[6-9]|2\d|3[01])\.|192\.168\.)/.test(destino);
    return 'não foi possível alcançar o Oracle em ' + destino + ' (' + codigo + ').' +
      (redeInterna
        ? ' Esse endereço é de rede interna: o computador precisa estar conectado à rede da PUC.'
        : '') +
      ' Confira também o DB_CONNECT_STRING.';
  }
  if (/^NJS-51[245]$/.test(codigo)) {
    return 'DB_CONNECT_STRING com erro de sintaxe (' + codigo + '). Copie a linha do README, ' +
      'conferindo os parênteses.';
  }
  if (codigo === 'NJS-116' || codigo === 'NJS-138') {
    return 'o Oracle recusou o modo Thin do driver (' + codigo + '). Instale o Oracle Instant Client ' +
      'e informe a pasta em ORACLE_CLIENT_DIR no backend/.env.';
  }
  if (codigo === 'DPI-1047') {
    return 'o Oracle Instant Client não foi encontrado na pasta de ORACLE_CLIENT_DIR (DPI-1047).';
  }
  if (codigo === 'NJS-047') {
    return 'não há pool de conexões (NJS-047): ' + motivoSemPool;
  }
  if (codigo === 'NJS-040') {
    return 'todas as conexões do pool ficaram ocupadas por mais de 20 s (NJS-040).';
  }
  if (codigo === 'ORA-00942') {
    return 'tabela não encontrada (ORA-00942). Rode o script backend/sql/devtrack.sql no ' +
      'usuário Oracle configurado no .env.';
  }
  return mensagem;
}

/**
 * Cria o pool padrão e confere se o Oracle responde (SELECT 1 FROM DUAL).
 * Se a consulta falhar, o pool continua criado: quando a rede voltar, as
 * próximas requisições conectam sozinhas. Lança o erro para quem chamou
 * mostrar o motivo.
 */
export async function iniciarBanco(): Promise<void> {
  const { usuario, senha, stringConexao, pastaClienteOracle } = ambiente.banco;

  if (usuario === undefined || senha === undefined || stringConexao === undefined) {
    const faltando = [
      usuario === undefined ? 'DB_USER' : '',
      senha === undefined ? 'DB_PASSWORD' : '',
      stringConexao === undefined ? 'DB_CONNECT_STRING' : ''
    ].filter((nome) => nome !== '');

    motivoSemPool = 'faltam variáveis no backend/.env: ' + faltando.join(', ') +
      '. Copie o backend/.env.example para backend/.env e preencha.';
    throw new ErroConfiguracaoBanco(motivoSemPool);
  }

  try {
    // Modo Thick só quando a pasta do Instant Client foi informada. Precisa
    // acontecer antes da primeira conexão.
    if (pastaClienteOracle !== undefined && oracledb.thin) {
      oracledb.initOracleClient({ libDir: pastaClienteOracle });
    }

    // Sem poolAlias = pool padrão, o que oracledb.getConnection() usa.
    await oracledb.createPool({
      user: usuario,
      password: senha,
      connectString: stringConexao,
      ...CONFIGURACAO_POOL
    });
  } catch (erro) {
    motivoSemPool = explicarErroBanco(erro);
    throw erro;
  }

  const conexao = await oracledb.getConnection();
  try {
    await conexao.execute('SELECT 1 FROM DUAL');
  } finally {
    await conexao.close();
  }
}

/** Fecha o pool, esperando até 5 s pelas conexões em uso. Sem pool, não faz nada. */
export async function encerrarBanco(): Promise<void> {
  let pool: oracledb.Pool;
  try {
    pool = oracledb.getPool();
  } catch {
    return; // o pool nunca foi criado (ex.: .env incompleto)
  }
  motivoSemPool = 'o pool foi fechado porque o servidor está sendo encerrado.';
  await pool.close(5);
}

/**
 * Atalho para os repositórios: pega uma conexão do pool, executa o SQL e
 * devolve a conexão, mesmo se der erro. Cada linha volta como objeto, com
 * os nomes dos apelidos entre aspas do SELECT (ex.: nome AS "nome").
 * autoCommit ligado: INSERT/UPDATE de um comando só já ficam gravados. Para
 * vários comandos numa transação, use oracledb.getConnection() e commit().
 *
 *   const { rows } = await consultar<Projeto>('SELECT id AS "id", nome AS "nome" FROM projetos');
 */
export async function consultar<T>(
  sql: string,
  parametros: oracledb.BindParameters = {},
  opcoes: oracledb.ExecuteOptions = {}
): Promise<oracledb.Result<T>> {
  const conexao = await oracledb.getConnection();
  try {
    return await conexao.execute<T>(sql, parametros, {
      outFormat: oracledb.OUT_FORMAT_OBJECT,
      autoCommit: true,
      ...opcoes
    });
  } finally {
    await conexao.close();
  }
}

/** O que GET /api/status/banco e npm run db:testar mostram. */
export interface SituacaoBanco {
  /** Versão do servidor Oracle, ex.: "21.3.0.0.0". */
  versao: string;
  /** Usuário (schema) conectado. */
  usuario: string;
  /** Data e hora do servidor do banco, com o fuso. */
  horaDoBanco: string;
  /** Linhas em cada tabela do script; null = a tabela não existe. */
  tabelas: Record<string, number | null>;
  /** Usuários com senha fora do formato bcrypt; null = sem tabela usuarios. */
  senhasSemHash: number | null;
}

/** Confere o banco: versão, usuário conectado e conteúdo das tabelas. */
export async function verificarBanco(): Promise<SituacaoBanco> {
  const conexao = await oracledb.getConnection();
  const comoObjeto = { outFormat: oracledb.OUT_FORMAT_OBJECT };

  try {
    const sessao = await conexao.execute<{ usuario: string; agora: string }>(
      `SELECT USER AS "usuario",
              TO_CHAR(SYSTIMESTAMP, 'YYYY-MM-DD HH24:MI:SS TZH:TZM') AS "agora"
         FROM DUAL`,
      {},
      comoObjeto
    );

    // O nome da tabela vem da lista fixa TABELAS, nunca de quem chama a API:
    // por isso pode ser concatenado no SQL (nome de tabela não vai em bind).
    const tabelas: Record<string, number | null> = {};
    for (const tabela of TABELAS) {
      try {
        const contagem = await conexao.execute<{ total: number }>(
          'SELECT COUNT(*) AS "total" FROM ' + tabela, {}, comoObjeto
        );
        tabelas[tabela] = contagem.rows?.[0]?.total ?? 0;
      } catch (erro) {
        if (codigoDoErro(erro) !== 'ORA-00942') { throw erro; }
        tabelas[tabela] = null;
      }
    }

    // Hash bcrypt: "$2b$10$" + 53 caracteres = 60 no total.
    let senhasSemHash: number | null = null;
    if (tabelas.usuarios !== null) {
      const semHash = await conexao.execute<{ total: number }>(
        `SELECT COUNT(*) AS "total"
           FROM usuarios
          WHERE NOT (senha LIKE '$2_$__$%' AND LENGTH(senha) = 60)`,
        {},
        comoObjeto
      );
      senhasSemHash = semHash.rows?.[0]?.total ?? 0;
    }

    return {
      versao: conexao.oracleServerVersionString,
      usuario: sessao.rows?.[0]?.usuario ?? '',
      horaDoBanco: sessao.rows?.[0]?.agora ?? '',
      tabelas,
      senhasSemHash
    };
  } finally {
    await conexao.close();
  }
}
