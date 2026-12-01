/* ==========================================================================
   Autor: João Vitor Iha
   Arquivo: backend/src/repositories/historico.repository.ts
   Projeto: DevTrack | PI-II-TIME28
   Objetivo: funções que buscam e salvam o histórico da demanda (Reunião 5).
   Quem altera uma demanda chama registrarHistorico. Agora os dados vêm da
   tabela historico do Oracle.
   ========================================================================== */

import oracledb from 'oracledb';
import type { Historico, NovoHistorico } from '../types/historico.js';

// linha que volta do SELECT: o Date do banco ainda não virou texto
type LinhaHistorico = Omit<Historico, 'dataHora'> & { dataHora: Date; autor: string | null };

// os apelidos entre aspas fazem as colunas voltarem com o mesmo nome do tipo
// o JOIN traz o nome de quem fez a alteração
const SELECT_HISTORICO = `
  SELECT h.id               AS "id",
         h.demanda_id       AS "demandaId",
         h.usuario_id       AS "usuarioId",
         h.campo            AS "campo",
         h.valor_anterior   AS "valorAnterior",
         h.valor_novo       AS "valorNovo",
         h.comentario       AS "comentario",
         h.horas            AS "horas",
         TO_CHAR(h.data_apontamento, 'YYYY-MM-DD') AS "dataApontamento",
         h.data_hora        AS "dataHora",
         u.nome             AS "autor"
    FROM historico h
    LEFT JOIN usuarios u ON u.id = h.usuario_id`;

// a data/hora vem como Date, a tela espera texto no formato ISO
function paraResposta(linha: LinhaHistorico) {
  return { ...linha, dataHora: linha.dataHora.toISOString() };
}

// lista o histórico de uma demanda, na ordem em que aconteceu
export async function listarHistorico(demandaId: number) {
  const conexao = await oracledb.getConnection();

  try {
    const resultado = await conexao.execute<LinhaHistorico>(
      SELECT_HISTORICO + ' WHERE h.demanda_id = :demandaId ORDER BY h.data_hora, h.id',
      { demandaId: demandaId },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    return (resultado.rows ?? []).map(paraResposta);
  } finally {
    await conexao.close();
  }
}

// salva um registro novo no histórico
// o id e a data/hora quem gera é o banco (IDENTITY e SYSTIMESTAMP)
// a hora vai no fuso de Brasília: o Oracle da PUC está em UTC e ficava 3h adiantada
export async function registrarHistorico(dados: NovoHistorico) {
  const conexao = await oracledb.getConnection();

  try {
    const resultado = await conexao.execute<{ id: number[] }>(
      `INSERT INTO historico
         (demanda_id, usuario_id, campo, valor_anterior, valor_novo,
          comentario, horas, data_apontamento, data_hora)
       VALUES
         (:demandaId, :usuarioId, :campo, :valorAnterior, :valorNovo,
          :comentario, :horas, TO_DATE(:dataApontamento, 'YYYY-MM-DD'),
          CAST(SYSTIMESTAMP AT TIME ZONE 'America/Sao_Paulo' AS TIMESTAMP))
       RETURNING id INTO :id`,
      {
        demandaId: dados.demandaId,
        usuarioId: dados.usuarioId,
        campo: dados.campo,
        valorAnterior: dados.valorAnterior,
        valorNovo: dados.valorNovo,
        comentario: dados.comentario ?? null,
        horas: dados.horas ?? null,
        dataApontamento: dados.dataApontamento ?? null,
        id: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER }
      },
      { autoCommit: true }
    );

    // pega o id que o banco gerou e busca o registro completo (com o autor)
    const novoId = resultado.outBinds!.id[0];
    const busca = await conexao.execute<LinhaHistorico>(
      SELECT_HISTORICO + ' WHERE h.id = :id',
      { id: novoId },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    return paraResposta(busca.rows![0]!);
  } finally {
    await conexao.close();
  }
}
