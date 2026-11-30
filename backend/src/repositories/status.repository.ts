/* ==========================================================================
   Autor: João Vitor Iha
   Arquivo: backend/src/repositories/status.repository.ts
   Projeto: DevTrack | PI-II-TIME28
   Objetivo: função que muda o status da demanda (Reunião 5). Agora faz um
   UPDATE na tabela demandas do Oracle. As rotas continuam iguais.
   ========================================================================== */

import oracledb from 'oracledb';
import { buscarDemandaPorId } from './comentarios.repository.js';
import type { Status } from '../types/demanda.js';

// troca o status e atualiza a data da última alteração
// a hora vai no fuso de Brasília: o Oracle da PUC está em UTC e a data ficava 3h adiantada
export async function alterarStatus(id: number, novoStatus: Status) {
  // pega uma conexão do pool que é criado quando o servidor sobe
  const conexao = await oracledb.getConnection();

  try {
    const resultado = await conexao.execute(
      `UPDATE demandas
          SET status = :status,
              data_atualizacao = CAST(SYSTIMESTAMP AT TIME ZONE 'America/Sao_Paulo' AS TIMESTAMP)
        WHERE id = :id`,
      { status: novoStatus, id: id },
      { autoCommit: true }
    );

    // nenhuma linha alterada = a demanda não existe
    if (resultado.rowsAffected === 0) {
      return undefined;
    }
  } finally {
    // devolve a conexão pro pool mesmo se der erro
    await conexao.close();
  }

  return buscarDemandaPorId(id);
}
