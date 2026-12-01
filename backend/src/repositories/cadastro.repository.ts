// Autor exclusivo: Breno Rogeri Miquelino
/* ========================================================================
   Autor: Breno Rogeri Miquelino
   Arquivo: backend/src/repositories/cadastro.repository.ts
   Alteração (Pedro Asher Cavalheri e Silva): datas de criação, atualização e histórico gravadas no horário de Brasília, igual ao PR #71.
   ======================================================================== */

import oracledb from 'oracledb';
import { consultar } from '../config/database.js';
import type { Demanda, Prioridade, Tipo } from '../types/demanda.js';
import type { Projeto } from '../types/projeto.js';

const SELECT_DEMANDA = `
  SELECT id                AS "id",
         titulo            AS "titulo",
         descricao         AS "descricao",
         tipo              AS "tipo",
         prioridade        AS "prioridade",
         status            AS "status",
         projeto_id        AS "projetoId",
         responsavel_id    AS "responsavelId",
         TO_CHAR(data_criacao, 'YYYY-MM-DD"T"HH24:MI:SS".000Z"') AS "dataCriacao",
         TO_CHAR(data_atualizacao, 'YYYY-MM-DD"T"HH24:MI:SS".000Z"') AS "dataAtualizacao",
         TO_CHAR(prazo_finalizacao, 'YYYY-MM-DD') AS "prazoFinalizacao"
    FROM demandas`;

export interface NovaDemanda {
  titulo: string;
  descricao: string;
  tipo: Tipo;
  prioridade: Prioridade;
  projetoId: number;
  responsavelId: number | null;
  prazoFinalizacao: string | null;
}

export interface AtualizacaoDemanda {
  responsavelId: number | null;
  prioridade: Prioridade;
  prazoFinalizacao: string | null;
}

export async function listarProjetos(): Promise<Projeto[]> {
  const resultado = await consultar<Projeto>(
    'SELECT id AS "id", nome AS "nome" FROM projetos ORDER BY nome'
  );
  return resultado.rows ?? [];
}

export async function resolverProjetoId(valor: unknown): Promise<number | undefined> {
  if (typeof valor === 'number' || (typeof valor === 'string' && valor.trim() !== '' && Number.isSafeInteger(Number(valor)))) {
    const id = Number(valor);
    if (!Number.isSafeInteger(id) || id <= 0) return undefined;

    const resultado = await consultar<{ id: number }>(
      'SELECT id AS "id" FROM projetos WHERE id = :id',
      { id }
    );
    return resultado.rows?.[0]?.id;
  }

  if (typeof valor !== 'string' || valor.trim() === '') {
    return undefined;
  }

  const resultado = await consultar<{ id: number }>(
    'SELECT id AS "id" FROM projetos WHERE LOWER(nome) = LOWER(:nome)',
    { nome: valor.trim() }
  );
  return resultado.rows?.[0]?.id;
}

export async function usuarioExiste(id: number): Promise<boolean> {
  if (!Number.isSafeInteger(id) || id <= 0) return false;
  const resultado = await consultar<{ id: number }>(
    'SELECT id AS "id" FROM usuarios WHERE id = :id',
    { id }
  );
  return resultado.rows?.[0] !== undefined;
}

export async function buscarDemandaParaEdicao(id: number): Promise<Demanda | undefined> {
  const resultado = await consultar<Demanda>(SELECT_DEMANDA + ' WHERE id = :id', { id });
  return resultado.rows?.[0];
}

export async function criarDemanda(novaDemanda: NovaDemanda): Promise<Demanda> {
  const conexao = await oracledb.getConnection();

  try {
    const insercao = await conexao.execute<{ id: number[] }>(
      `INSERT INTO demandas
         (titulo, descricao, tipo, prioridade, projeto_id, responsavel_id, prazo_finalizacao, data_criacao, data_atualizacao)
       VALUES
         (:titulo, :descricao, :tipo, :prioridade, :projetoId, :responsavelId,
          TO_DATE(:prazoFinalizacao, 'YYYY-MM-DD'), CAST(SYSTIMESTAMP AT TIME ZONE 'America/Sao_Paulo' AS TIMESTAMP), CAST(SYSTIMESTAMP AT TIME ZONE 'America/Sao_Paulo' AS TIMESTAMP))
       RETURNING id INTO :id`,
      {
        titulo: novaDemanda.titulo,
        descricao: novaDemanda.descricao,
        tipo: novaDemanda.tipo,
        prioridade: novaDemanda.prioridade,
        projetoId: novaDemanda.projetoId,
        responsavelId: novaDemanda.responsavelId,
        prazoFinalizacao: novaDemanda.prazoFinalizacao,
        id: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER }
      }
    );

    const idCriado = insercao.outBinds?.id?.[0];
    if (idCriado === undefined) {
      throw new Error('O Oracle não devolveu o ID da demanda criada.');
    }

    const consulta = await conexao.execute<Demanda>(
      SELECT_DEMANDA + ' WHERE id = :id',
      { id: idCriado },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    const demanda = consulta.rows?.[0];
    if (demanda === undefined) {
      throw new Error('A demanda foi inserida, mas não pôde ser consultada.');
    }

    await conexao.commit();
    return demanda;
  } catch (erro) {
    try {
      await conexao.rollback();
    } catch {
      // Preserva o erro original da operação, mesmo se o rollback também falhar.
    }
    throw erro;
  } finally {
    await conexao.close();
  }
}

// Atualiza apenas os campos permitidos pela tela de edição e regista a alteração.
export async function atualizarDemanda(
  id: number,
  atualizacao: AtualizacaoDemanda,
  usuarioId: number
): Promise<Demanda | undefined> {
  const conexao = await oracledb.getConnection();

  try {
    // Bloqueia a linha durante a comparação para não perder alterações concorrentes.
    const consultaAtual = await conexao.execute<{
      responsavelId: number | null;
      prioridade: Prioridade;
      prazoFinalizacao: string | null;
    }>(
      `SELECT responsavel_id AS "responsavelId",
              prioridade AS "prioridade",
              TO_CHAR(prazo_finalizacao, 'YYYY-MM-DD') AS "prazoFinalizacao"
         FROM demandas
        WHERE id = :id
        FOR UPDATE`,
      { id },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    const anterior = consultaAtual.rows?.[0];
    if (anterior === undefined) return undefined;

    const alteracoes = [
      {
        campo: 'responsável',
        valorAnterior: anterior.responsavelId === null ? null : String(anterior.responsavelId),
        valorNovo: atualizacao.responsavelId === null ? null : String(atualizacao.responsavelId)
      },
      {
        campo: 'prioridade',
        valorAnterior: anterior.prioridade,
        valorNovo: atualizacao.prioridade
      },
      {
        campo: 'prazo',
        valorAnterior: anterior.prazoFinalizacao,
        valorNovo: atualizacao.prazoFinalizacao
      }
    ];

    await conexao.execute(
      `UPDATE demandas
          SET responsavel_id = :responsavelId,
              prioridade = :prioridade,
              prazo_finalizacao = TO_DATE(:prazoFinalizacao, 'YYYY-MM-DD'),
              data_atualizacao = CAST(SYSTIMESTAMP AT TIME ZONE 'America/Sao_Paulo' AS TIMESTAMP)
        WHERE id = :id`,
      {
        responsavelId: atualizacao.responsavelId,
        prioridade: atualizacao.prioridade,
        prazoFinalizacao: atualizacao.prazoFinalizacao,
        id
      }
    );

    for (const alteracao of alteracoes) {
      if (alteracao.valorAnterior === alteracao.valorNovo) continue;

      await conexao.execute(
        `INSERT INTO historico
           (demanda_id, usuario_id, campo, valor_anterior, valor_novo, data_hora)
         VALUES
           (:demandaId, :usuarioId, :campo, :valorAnterior, :valorNovo, CAST(SYSTIMESTAMP AT TIME ZONE 'America/Sao_Paulo' AS TIMESTAMP))`,
        {
          demandaId: id,
          usuarioId,
          campo: alteracao.campo,
          valorAnterior: alteracao.valorAnterior,
          valorNovo: alteracao.valorNovo
        }
      );
    }

    const consultaAtualizada = await conexao.execute<Demanda>(
      SELECT_DEMANDA + ' WHERE id = :id',
      { id },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    const demanda = consultaAtualizada.rows?.[0];
    if (demanda === undefined) {
      throw new Error('A demanda foi atualizada, mas não pôde ser consultada.');
    }

    await conexao.commit();
    return demanda;
  } catch (erro) {
    try {
      await conexao.rollback();
    } catch {
      // Preserva o erro original se o rollback também falhar.
    }
    throw erro;
  } finally {
    await conexao.close();
  }
}