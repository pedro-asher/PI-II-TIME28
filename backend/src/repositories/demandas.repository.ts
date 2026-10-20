/* ==========================================================================
   Autor: Pedro Asher Cavalheri e Silva
   Arquivo: backend/src/repositories/demandas.repository.ts
   Projeto: DevTrack | PI-II-TIME28
   Objetivo: acesso às demandas em memória para a listagem (Reunião 4,
   item 2.2 — parte individual do Aluno 3): filtros, busca e ordenação.

   A rota (routes/demandas.routes.ts) valida a URL e chama listarDemandas()
   com os filtros já conferidos. Quando o banco de dados entrar, só este
   arquivo muda: a rota continua a mesma.
   ========================================================================== */

import { demandas } from '../data/demandas.js';
import { projetos } from '../data/projetos.js';
import { usuarios } from '../data/usuarios.js';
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

/** Troca os ids de projeto e responsável pelos nomes que a tela mostra. */
function paraListagem(demanda: Demanda): DemandaListada {
  const projeto = projetos.find((p) => p.id === demanda.projetoId);
  const responsavel = usuarios.find((u) => u.id === demanda.responsavelId);

  return {
    id: demanda.id,
    titulo: demanda.titulo,
    tipo: demanda.tipo,
    prioridade: demanda.prioridade,
    status: demanda.status,
    projeto: projeto?.nome ?? 'Projeto não encontrado',
    responsavel: responsavel?.nome ?? null,
    dataCriacao: demanda.dataCriacao,
    prazoFinalizacao: demanda.prazoFinalizacao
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
 * É async para manter o mesmo formato quando os dados vierem do banco.
 */
export async function listarDemandas(filtros: FiltrosDemanda = {}): Promise<DemandaListada[]> {
  // 1) Filtros. Cada condição só elimina a demanda se o filtro foi informado.
  let resultado = demandas.filter((d) => {
    if (filtros.status !== undefined && d.status !== filtros.status) return false;
    if (filtros.prioridade !== undefined && d.prioridade !== filtros.prioridade) return false;
    if (filtros.tipo !== undefined && d.tipo !== filtros.tipo) return false;
    if (filtros.responsavelId !== undefined && d.responsavelId !== filtros.responsavelId) return false;
    if (filtros.projetoId !== undefined && d.projetoId !== filtros.projetoId) return false;
    return true;
  });

  // 2) Busca textual no título OU na descrição, sem diferenciar acentos e maiúsculas.
  if (filtros.busca !== undefined) {
    const termo = normalizar(filtros.busca);
    resultado = resultado.filter(
      (d) => normalizar(d.titulo).includes(termo) || normalizar(d.descricao).includes(termo)
    );
  }

  // 3) Ordenação. O filter() acima já devolveu uma lista nova, então ordenar
  //    aqui não altera os dados em memória que as outras rotas também usam.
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

  // 4) Troca os ids pelos nomes.
  return resultado.map(paraListagem);
}

// Busca uma demanda pelo id e já coloca o nome do projeto e do responsável.
// Usada na tela de Detalhes (Aluno 5 - João Vitor Iha).
export async function buscarDemandaPorId(id: number) {
  const demanda = demandas.find((d) => d.id === id);

  // se não achou, devolve undefined e a rota responde 404
  if (demanda === undefined) {
    return undefined;
  }

  const projeto = projetos.find((p) => p.id === demanda.projetoId);
  const responsavel = usuarios.find((u) => u.id === demanda.responsavelId);

  // junta os dados da demanda com os nomes
  return {
    ...demanda,
    projeto: projeto?.nome ?? 'Projeto não encontrado',
    responsavel: responsavel?.nome ?? null
  };
}
