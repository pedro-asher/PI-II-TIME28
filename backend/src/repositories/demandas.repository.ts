/* ==========================================================================
   Autor: Pedro Asher Cavalheri e Silva
   Arquivo: backend/src/repositories/demandas.repository.ts
   Projeto: DevTrack | PI-II-TIME28
   Objetivo: acesso às demandas para a listagem (Reunião 4, item 2.2 —
   parte individual do Aluno 3): filtros, busca e ordenação.

   A rota (routes/demandas.routes.ts) valida a URL e chama listarDemandas()
   com os filtros já conferidos.

   Reunião 5: as demandas passam a vir da tabela demandas do Oracle (script
   backend/sql/devtrack.sql), com JOIN em projetos e usuarios para trazer os
   nomes. Mudou só este arquivo; a rota continua a mesma.

   Filtros, busca e ordenação continuam no JavaScript, sobre o resultado do
   SELECT: a busca ignora acentos e maiúsculas ("critica" encontra "Crítica")
   e a prioridade segue a ordem do Documento de Visão (Crítica antes de
   Baixa), o que o ORDER BY do Oracle não faz sozinho (ele compara o texto
   byte a byte).
   ========================================================================== */

import { consultar } from '../config/database.js';
import {
  PRIORIDADES,
  STATUS,
  type Demanda,
  type DemandaListada,
  type Prioridade,
  type Status,
  type Tipo
} from '../types/demanda.js';

/* Campos pelos quais a listagem pode ser ordenada (item 2.3 do Documento de Visão). */
export const CAMPOS_ORDENACAO = ['prioridade', 'dataCriacao', 'prazo', 'status'] as const;
export type CampoOrdenacao = (typeof CAMPOS_ORDENACAO)[number];

/* Filtros que a rota já conferiu. Todos são opcionais: o que não vier
   simplesmente não é aplicado. */
export interface FiltrosDemanda {
  status?: Status;
  prioridade?: Prioridade;
  tipo?: Tipo;
  responsavelId?: number;
  projetoId?: number;
  busca?: string;
  ordenarPor?: CampoOrdenacao;
  ordem?: 'asc' | 'desc';
}

/* Uma linha do SELECT abaixo: a demanda com os nomes do projeto e do
   responsável, que já vêm resolvidos pelo JOIN. */
interface LinhaDemanda extends Demanda {
  projeto: string;
  responsavel: string | null;
}

/* JOIN com projetos: toda demanda tem projeto (projeto_id é NOT NULL).
   LEFT JOIN com usuarios: o responsável é opcional; sem ele, o nome vem null.
   TO_CHAR devolve as datas como texto no mesmo formato dos dados de teste
   ('2026-09-01T10:00:00.000Z' e '2026-11-19'), então filtros, ordenação e a
   tela continuam iguais. Os apelidos entre aspas fazem as colunas voltarem
   com os nomes dos campos do tipo Demanda (sem aspas, viriam em maiúsculas).
   ORDER BY d.id: sem ordenação escolhida, a lista sai na ordem dos ids. */
const SELECT_LISTAGEM = `
  SELECT d.id             AS "id",
         d.titulo         AS "titulo",
         d.descricao      AS "descricao",
         d.tipo           AS "tipo",
         d.prioridade     AS "prioridade",
         d.status         AS "status",
         d.projeto_id     AS "projetoId",
         d.responsavel_id AS "responsavelId",
         TO_CHAR(d.data_criacao, 'YYYY-MM-DD"T"HH24:MI:SS".000Z"')     AS "dataCriacao",
         TO_CHAR(d.data_atualizacao, 'YYYY-MM-DD"T"HH24:MI:SS".000Z"') AS "dataAtualizacao",
         TO_CHAR(d.prazo_finalizacao, 'YYYY-MM-DD')                     AS "prazoFinalizacao",
         p.nome           AS "projeto",
         u.nome           AS "responsavel"
    FROM demandas d
    JOIN projetos p      ON p.id = d.projeto_id
    LEFT JOIN usuarios u ON u.id = d.responsavel_id
    ORDER BY d.id`;

/** Tira acentos, espaços extras e maiúsculas: "Relatório" -> "relatorio".
 *  Usada na busca e na rota, para "critica" encontrar "Crítica". */
export function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/** Monta o objeto que a tela recebe. Os nomes do projeto e do responsável
 *  já vieram prontos do JOIN do SELECT_LISTAGEM. */
function paraListagem(linha: LinhaDemanda): DemandaListada {
  return {
    id: linha.id,
    titulo: linha.titulo,
    tipo: linha.tipo,
    prioridade: linha.prioridade,
    status: linha.status,
    projeto: linha.projeto,
    responsavel: linha.responsavel,
    dataCriacao: linha.dataCriacao,
    prazoFinalizacao: linha.prazoFinalizacao
  };
}

/** Compara duas demandas pelo campo escolhido, em ordem crescente.
 *  Devolve um número negativo se "a" vem antes, positivo se "b" vem antes. */
function comparar(a: Demanda, b: Demanda, campo: CampoOrdenacao): number {
  if (campo === 'prioridade') {
    // Pela posição na lista: Crítica (0) vem antes de Baixa (3).
    return PRIORIDADES.indexOf(a.prioridade) - PRIORIDADES.indexOf(b.prioridade);
  }
  if (campo === 'status') {
    // Pela ordem do fluxo: Aberta, Em andamento, Em revisão, Concluída, Cancelada.
    return STATUS.indexOf(a.status) - STATUS.indexOf(b.status);
  }
  if (campo === 'dataCriacao') {
    // Datas no formato ISO podem ser comparadas como texto.
    return a.dataCriacao.localeCompare(b.dataCriacao);
  }
  // campo === 'prazo'
  return (a.prazoFinalizacao ?? '').localeCompare(b.prazoFinalizacao ?? '');
}

/**
 * Lista as demandas aplicando, nesta ordem: filtros, busca e ordenação.
 * Os dados vêm do Oracle (SELECT_LISTAGEM); filtros, busca e ordenação são aplicados aqui.
 */
export async function listarDemandas(filtros: FiltrosDemanda = {}): Promise<DemandaListada[]> {
  // 1) Busca as demandas no Oracle, já com os nomes do projeto e do responsável.
  const consulta = await consultar<LinhaDemanda>(SELECT_LISTAGEM);
  const todas = consulta.rows ?? [];

  // 2) Filtros. Cada condição só elimina a demanda se o filtro foi informado.
  let resultado = todas.filter((d) => {
    if (filtros.status !== undefined && d.status !== filtros.status) return false;
    if (filtros.prioridade !== undefined && d.prioridade !== filtros.prioridade) return false;
    if (filtros.tipo !== undefined && d.tipo !== filtros.tipo) return false;
    if (filtros.responsavelId !== undefined && d.responsavelId !== filtros.responsavelId) return false;
    if (filtros.projetoId !== undefined && d.projetoId !== filtros.projetoId) return false;
    return true;
  });

  // 3) Busca textual no título OU na descrição, sem diferenciar acentos e maiúsculas.
  if (filtros.busca !== undefined) {
    const termo = normalizar(filtros.busca);
    resultado = resultado.filter(
      (d) => normalizar(d.titulo).includes(termo) || normalizar(d.descricao).includes(termo)
    );
  }

  // 4) Ordenação, sobre a lista que veio do banco nesta chamada.
  if (filtros.ordenarPor !== undefined) {
    const campo = filtros.ordenarPor;
    const ordem = filtros.ordem ?? 'asc';

    resultado.sort((a, b) => {
      // Demandas sem prazo ficam sempre no fim, em qualquer direção.
      if (campo === 'prazo') {
        if (a.prazoFinalizacao === null && b.prazoFinalizacao === null) return 0;
        if (a.prazoFinalizacao === null) return 1;
        if (b.prazoFinalizacao === null) return -1;
      }
      const diferenca = comparar(a, b, campo);
      return ordem === 'desc' ? -diferenca : diferenca;
    });
  }

  // 5) Monta o formato que a tela recebe.
  return resultado.map(paraListagem);
}