/* ==========================================================================
   Autor: Bruno Duarte Locatelli
   Arquivo: backend/src/repositories/dashboard.repository.ts
   Projeto: DevTrack | PI-II-TIME28
   Objetivo: calcula os indicadores da tela de Dashboard (Reunião 4,
   item 2.2 — parte individual do Bruno), a partir das demandas em memória.

   Critérios definidos pela equipe (Documento de Visão, item 2.4):

   - "Em aberto": demanda que ainda precisa de trabalho, ou seja, com status
     Aberta, Em andamento ou Em revisão. Concluída e Cancelada são estados
     finais e ficam de fora. Usamos esse critério (e não só o status
     "Aberta") porque uma demanda crítica em andamento ou em revisão continua
     sendo um risco para o projeto e precisa aparecer no dashboard.

   - "Próximas do prazo": demanda em aberto (critério acima), com prazo de
     finalização definido, cujo prazo cai entre hoje e os próximos 7 dias
     (inclusive). 7 dias = uma semana de trabalho, tempo suficiente para o
     Líder reagir. O número de dias pode ser trocado pela URL (?dias=).

   - Demandas em aberto com prazo já vencido não entram em "próximas do
     prazo" (o prazo já passou): aparecem numa lista separada, "atrasadas".

   Assim como no repositório do Pedro, a rota só chama a função daqui.
   Quando o banco de dados entrar, só este arquivo muda.
   ========================================================================== */

import { demandas } from '../data/demandas.js';
import { projetos } from '../data/projetos.js';
import { usuarios } from '../data/usuarios.js';
import {
  PRIORIDADES,
  STATUS,
  TIPOS,
  type Demanda,
  type Status
} from '../types/demanda.js';

/** Quantos dias à frente contam como "próximo do prazo", se a URL não disser. */
export const DIAS_PADRAO = 7;

/** Status que contam como "em aberto" (ver critério no topo do arquivo). */
export const STATUS_EM_ABERTO: readonly Status[] = ['Aberta', 'Em andamento', 'Em revisão'];

/** Resumo de uma demanda para as listas do dashboard (nomes no lugar dos ids). */
export interface DemandaResumo {
  id: number;
  titulo: string;
  prioridade: string;
  status: string;
  projeto: string;
  responsavel: string | null;
  prazoFinalizacao: string | null;
  diasParaPrazo: number | null; // negativo = atrasada há N dias
}

/** Formato completo devolvido por GET /dashboard. */
export interface Dashboard {
  geradoEm: string;
  criterios: { emAberto: readonly Status[]; proximasDoPrazoDias: number };
  total: number;
  porStatus: Record<string, number>;
  porPrioridade: Record<string, number>;
  porTipo: Record<string, number>;
  criticasEmAberto: { total: number; demandas: DemandaResumo[] };
  proximasDoPrazo: { total: number; demandas: DemandaResumo[] };
  atrasadas: { total: number; demandas: DemandaResumo[] };
}

/** Converte uma data (Date ou texto ISO) em "AAAA-MM-DD" no fuso local,
 *  para comparar só o dia, sem a hora. */
function apenasDia(data: Date): string {
  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  const dia = String(data.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

/** Quantos dias faltam de "hoje" até o prazo (negativo se já passou).
 *  O prazo pode vir como '2026-10-25' ou '2026-10-25T00:00:00.000Z':
 *  usamos só os 10 primeiros caracteres (a data). */
function diasAte(prazo: string, hoje: string): number {
  const umDia = 24 * 60 * 60 * 1000;
  // Date.UTC evita que horário de verão ou fuso mudem a conta.
  const [a1 = 0, m1 = 1, d1 = 1] = hoje.split('-').map(Number);
  const [a2 = 0, m2 = 1, d2 = 1] = prazo.slice(0, 10).split('-').map(Number);
  return Math.round((Date.UTC(a2, m2 - 1, d2) - Date.UTC(a1, m1 - 1, d1)) / umDia);
}

/** Cria um objeto { valor: 0 } para cada valor da lista, para que categorias
 *  sem nenhuma demanda também apareçam no dashboard (com zero). */
function contadorZerado(valores: readonly string[]): Record<string, number> {
  const contador: Record<string, number> = {};
  for (const valor of valores) contador[valor] = 0;
  return contador;
}

/** Troca ids por nomes e calcula os dias até o prazo. */
function paraResumo(demanda: Demanda, hoje: string): DemandaResumo {
  const projeto = projetos.find((p) => p.id === demanda.projetoId);
  const responsavel = usuarios.find((u) => u.id === demanda.responsavelId);

  return {
    id: demanda.id,
    titulo: demanda.titulo,
    prioridade: demanda.prioridade,
    status: demanda.status,
    projeto: projeto?.nome ?? 'Projeto não encontrado',
    responsavel: responsavel?.nome ?? null,
    prazoFinalizacao: demanda.prazoFinalizacao,
    diasParaPrazo: demanda.prazoFinalizacao === null ? null : diasAte(demanda.prazoFinalizacao, hoje)
  };
}

/** Ordena por prazo (mais urgente primeiro); sem prazo vai para o fim. */
function porPrazo(a: DemandaResumo, b: DemandaResumo): number {
  return (a.diasParaPrazo ?? Infinity) - (b.diasParaPrazo ?? Infinity);
}

/**
 * Monta todos os indicadores do dashboard.
 * @param dias quantos dias à frente contam como "próximo do prazo".
 * @param agora data de referência (parâmetro existe para facilitar testes).
 * É async para manter o mesmo formato quando os dados vierem do banco.
 */
export async function obterDashboard(dias: number = DIAS_PADRAO, agora: Date = new Date()): Promise<Dashboard> {
  const hoje = apenasDia(agora);

  const porStatus = contadorZerado(STATUS);
  const porPrioridade = contadorZerado(PRIORIDADES);
  const porTipo = contadorZerado(TIPOS);

  const criticas: DemandaResumo[] = [];
  const proximas: DemandaResumo[] = [];
  const atrasadas: DemandaResumo[] = [];

  // Uma única passada pelas demandas calcula tudo.
  for (const demanda of demandas) {
    porStatus[demanda.status] = (porStatus[demanda.status] ?? 0) + 1;
    porPrioridade[demanda.prioridade] = (porPrioridade[demanda.prioridade] ?? 0) + 1;
    porTipo[demanda.tipo] = (porTipo[demanda.tipo] ?? 0) + 1;

    // As listas abaixo só consideram demandas em aberto.
    if (!STATUS_EM_ABERTO.includes(demanda.status)) continue;

    const resumo = paraResumo(demanda, hoje);

    if (demanda.prioridade === 'Crítica') criticas.push(resumo);

    if (resumo.diasParaPrazo !== null) {
      if (resumo.diasParaPrazo < 0) atrasadas.push(resumo);
      else if (resumo.diasParaPrazo <= dias) proximas.push(resumo);
    }
  }

  criticas.sort(porPrazo);
  proximas.sort(porPrazo);
  atrasadas.sort(porPrazo);

  return {
    geradoEm: agora.toISOString(),
    criterios: { emAberto: STATUS_EM_ABERTO, proximasDoPrazoDias: dias },
    total: demandas.length,
    porStatus,
    porPrioridade,
    porTipo,
    criticasEmAberto: { total: criticas.length, demandas: criticas },
    proximasDoPrazo: { total: proximas.length, demandas: proximas },
    atrasadas: { total: atrasadas.length, demandas: atrasadas }
  };
}
