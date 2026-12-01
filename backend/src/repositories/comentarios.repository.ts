/* ==========================================================================
   Autor: João Vitor Iha
   Arquivo: backend/src/repositories/comentarios.repository.ts
   Projeto: DevTrack | PI-II-TIME28
   Objetivo: funções que buscam e salvam os comentários (Reunião 4) e a
   demanda da tela de Detalhes. Agora os dados vêm das tabelas do Oracle,
   as rotas continuam iguais.
   ========================================================================== */

import oracledb from 'oracledb';
import type { Comentario } from '../types/comentario.js';
import type { Demanda } from '../types/demanda.js';

// linha que volta do SELECT: o Date do banco ainda não virou texto
type LinhaComentario = Omit<Comentario, 'dataHora'> & { dataHora: Date; autor: string | null };

type LinhaDemanda = Omit<Demanda, 'dataCriacao' | 'dataAtualizacao'> & {
  dataCriacao: Date;
  dataAtualizacao: Date;
  projeto: string | null;
  responsavel: string | null;
};

// os apelidos entre aspas fazem as colunas voltarem com o mesmo nome do tipo
// o JOIN traz o nome de quem escreveu
const SELECT_COMENTARIO = `
  SELECT c.id          AS "id",
         c.demanda_id  AS "demandaId",
         c.usuario_id  AS "usuarioId",
         c.texto       AS "texto",
         c.data_hora   AS "dataHora",
         u.nome        AS "autor"
    FROM comentarios c
    LEFT JOIN usuarios u ON u.id = c.usuario_id`;

// a data/hora vem como Date, a tela espera texto no formato ISO
function comentarioParaResposta(linha: LinhaComentario) {
  return { ...linha, dataHora: linha.dataHora.toISOString() };
}

// lista os comentários de uma demanda, na ordem em que foram feitos
export async function listarComentarios(demandaId: number) {
  const conexao = await oracledb.getConnection();

  try {
    const resultado = await conexao.execute<LinhaComentario>(
      SELECT_COMENTARIO + ' WHERE c.demanda_id = :demandaId ORDER BY c.data_hora, c.id',
      { demandaId: demandaId },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    return (resultado.rows ?? []).map(comentarioParaResposta);
  } finally {
    await conexao.close();
  }
}

// salva um comentário novo
// o id e a data/hora quem gera é o banco, quem manda não escolhe
// a hora vai no fuso de Brasília: o Oracle da PUC está em UTC e ficava 3h adiantada
export async function criarComentario(demandaId: number, usuarioId: number, texto: string) {
  const conexao = await oracledb.getConnection();

  try {
    const resultado = await conexao.execute<{ id: number[] }>(
      `INSERT INTO comentarios (demanda_id, usuario_id, texto, data_hora)
       VALUES (:demandaId, :usuarioId, :texto,
               CAST(SYSTIMESTAMP AT TIME ZONE 'America/Sao_Paulo' AS TIMESTAMP))
       RETURNING id INTO :id`,
      {
        demandaId: demandaId,
        usuarioId: usuarioId,
        texto: texto,
        id: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER }
      },
      { autoCommit: true }
    );

    // busca o comentário que acabou de entrar, já com o nome do autor
    const novoId = resultado.outBinds!.id[0];
    const busca = await conexao.execute<LinhaComentario>(
      SELECT_COMENTARIO + ' WHERE c.id = :id',
      { id: novoId },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    return comentarioParaResposta(busca.rows![0]!);
  } finally {
    await conexao.close();
  }
}

// Busca uma demanda pelo id e já coloca o nome do projeto e do responsável.
// Usada na tela de Detalhes (Aluno 5 - João Vitor Iha).
export async function buscarDemandaPorId(id: number) {
  const conexao = await oracledb.getConnection();

  try {
    // LEFT JOIN no responsável porque ele pode estar vazio
    const resultado = await conexao.execute<LinhaDemanda>(
      `SELECT d.id                AS "id",
              d.titulo            AS "titulo",
              d.descricao         AS "descricao",
              d.tipo              AS "tipo",
              d.prioridade        AS "prioridade",
              d.status            AS "status",
              d.projeto_id        AS "projetoId",
              d.responsavel_id    AS "responsavelId",
              d.data_criacao      AS "dataCriacao",
              d.data_atualizacao  AS "dataAtualizacao",
              TO_CHAR(d.prazo_finalizacao, 'YYYY-MM-DD') AS "prazoFinalizacao",
              p.nome              AS "projeto",
              u.nome              AS "responsavel"
         FROM demandas d
         LEFT JOIN projetos p ON p.id = d.projeto_id
         LEFT JOIN usuarios u ON u.id = d.responsavel_id
        WHERE d.id = :id`,
      { id: id },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );

    const linha = resultado.rows?.[0];

    // se não achou, devolve undefined e a rota responde 404
    if (linha === undefined) {
      return undefined;
    }

    return {
      ...linha,
      dataCriacao: linha.dataCriacao.toISOString(),
      dataAtualizacao: linha.dataAtualizacao.toISOString(),
      projeto: linha.projeto ?? 'Projeto não encontrado'
    };
  } finally {
    await conexao.close();
  }
}
