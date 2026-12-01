/* ==========================================================================
   Autor: Bruno Duarte Locatelli
   Arquivo: backend/src/repositories/dashboard.repository.ts
   Projeto: DevTrack | PI-II-TIME28
   Objetivo: calcula os indicadores da tela de Dashboard (Reunião 4,
   item 2.2 — parte individual do Bruno).

   Reunião 5: as demandas passam a vir da tabela demandas do Oracle (script
   backend/sql/devtrack.sql), com JOIN em projetos e usuarios para trazer os
   nomes. Mudou só este arquivo; a rota e o formato da resposta continuam
   os mesmos, então a tela do dashboard não precisa mudar.

   Indicadores mostrados (Documento de Visão):
   - total de demandas;
   - por status: abertas, em andamento, em revisão, concluídas e canceladas;
   - por prioridade e por tipo;
   - críticas em aberto;
   - próximas do prazo (e, à parte, as atrasadas).

   Critérios definidos pela equipe (Documento de Visão, item 2.4):

   - "Em aberto": demanda que ainda precisa de trabalho, ou seja, com status
     Aberta, Em andamento ou Em revisão. Concluída e Cancelada são estados
     finais e ficam de fora. Uma demanda crítica em andamento ou em revisão
     continua sendo um risco para o projeto e precisa aparecer no dashboard.

   - "Próximas do prazo": demanda em aberto, com prazo de finalização
     definido, cujo prazo cai entre hoje e os próximos 7 dias (inclusive).
     O número de dias pode ser trocado pela URL (?dias=).

   - Demandas em aberto com prazo já vencido não entram em "próximas do
     prazo": aparecem numa lista separada, "atrasadas".

   As contagens são feitas no JavaScript, sobre o resultado de um único
   SELECT, para que categorias sem nenhuma demanda também apareçam (com
   zero) e para usar a mesma regra de "em aberto" nas três listas.
   ========================================================================== */

import { consultar } from '../config/database.js';
import {
  PRIORIDADES,
  STATUS,
  TIPOS,
  type Prioridade,
  type Status,
  type Tipo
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

/* Uma linha do SELECT abaixo: só os campos que o dashboard usa. */
interface LinhaDashboard {
  id: number;
  titulo: string;
  tipo: Tipo;
  prioridade: Prioridade;
  status: Status;
  projeto: string;
  responsavel: string | null;
  prazoFinalizacao: string | null;
}

/* JOIN com projetos: toda demanda tem projeto (projeto_id é NOT NULL).
   LEFT JOIN com usuarios: o responsável é opcional; sem ele, o nome vem null.
   TO_CHAR devolve o prazo como texto 'AAAA-MM-DD' (só a data, sem hora e sem
   fuso), igual ao da listagem. Os apelidos entre aspas fazem as colunas
   voltarem com os nomes dos campos (sem aspas, viriam em maiúsculas). */
const SELECT_DASHBOARD = `
  SELECT d.id                                    AS "id",
         d.titulo                                AS "titulo",
         d.tipo                                  AS "tipo",
         d.prioridade                            AS "prioridade",
         d.status                                AS "status",
         p.nome                                  AS "projeto",
         u.nome                                  AS "responsavel",
         TO_CHAR(d.prazo_finalizacao, 'YYYY-MM-DD') AS "prazoFinalizacao"
    FROM demandas d
    JOIN projetos p ON p.id = d.projeto_id
    LEFT JOIN usuarios u ON u.id = d.responsavel_id
   ORDER BY d.id`;

/** Converte uma data em "AAAA-MM-DD" no fuso local, para comparar só o dia. */
function apenasDia(data: Date): string {
  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  const dia = String(data.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

/** Quantos dias faltam de "hoje" até o prazo (negativo se já passou). */
function diasAte(prazo: string, hoje: string): number {
  const umDia = 24 * 60 * 60 * 1000;
  // Date.UTC evita que horário de verão ou fuso mudem a conta.
  const [a1 = 0, m1 = 1, d1 = 1] = hoje.split('-').map(Number);
  const [a2 = 0, m2 = 1, d2 = 1] = prazo.slice(0, 10).split('-').map(Number);
  return Math.round((Date.UTC(a2, m2 - 1, d2) - Date.UTC(a1, m1 - 1, d1)) / umDia);
}

/** Cria { valor: 0 } para cada valor da lista, para que categorias sem
 * nenhuma demanda também apareçam no dashboard (com zero). */
function contadorZerado(valores: readonly string[]): Record<string, number> {
  const contador: Record<string, number> = {};
  for (const valor of valores) contador[valor] = 0;
  return contador;
}

/** Monta o resumo da demanda; os nomes já vieram prontos do JOIN. */
function paraResumo(linha: LinhaDashboard, hoje: string): DemandaResumo {
  return {
    id: linha.id,
    titulo: linha.titulo,
    prioridade: linha.prioridade,
    status: linha.status,
    projeto: linha.projeto,
    responsavel: linha.responsavel ?? null,
    prazoFinalizacao: linha.prazoFinalizacao ?? null,
    diasParaPrazo: linha.prazoFinalizacao ? diasAte(linha.prazoFinalizacao, hoje) : null
  };
}

/** Ordena por prazo (mais urgente primeiro); sem prazo vai para o fim. */
function porPrazo(a: DemandaResumo, b: DemandaResumo): number {
  return (a.diasParaPrazo ?? Infinity) - (b.diasParaPrazo ?? Infinity);
}

/**
 * Monta todos os indicadores do dashboard a partir do Oracle.
 * @param dias quantos dias à frente contam como "próximo do prazo".
 * @param agora data de referência (parâmetro existe para facilitar testes).
 */
export async function obterDashboard(dias: number = DIAS_PADRAO, agora: Date = new Date()): Promise<Dashboard> {
  const hoje = apenasDia(agora);

  // 1) Busca as demandas no Oracle, já com os nomes do projeto e do responsável.
  const consulta = await consultar<LinhaDashboard>(SELECT_DASHBOARD);
  const linhas = consulta.rows ?? [];

  const porStatus = contadorZerado(STATUS);
  const porPrioridade = contadorZerado(PRIORIDADES);
  const porTipo = contadorZerado(TIPOS);

  const criticas: DemandaResumo[] = [];
  const proximas: DemandaResumo[] = [];
  const atrasadas: DemandaResumo[] = [];

  // 2) Uma única passada pelas linhas calcula tudo.
  for (const linha of linhas) {
    porStatus[linha.status] = (porStatus[linha.status] ?? 0) + 1;
    porPrioridade[linha.prioridade] = (porPrioridade[linha.prioridade] ?? 0) + 1;
    porTipo[linha.tipo] = (porTipo[linha.tipo] ?? 0) + 1;

    // As listas abaixo só consideram demandas em aberto.
    if (!STATUS_EM_ABERTO.includes(linha.status)) continue;

    const resumo = paraResumo(linha, hoje);

    if (linha.prioridade === 'Crítica') criticas.push(resumo);

    if (resumo.diasParaPrazo !== null) {
      if (resumo.diasParaPrazo < 0) atrasadas.push(resumo);
      else if (resumo.diasParaPrazo <= dias) proximas.push(resumo);
    }
  }

  criticas.sort(porPrazo);
  proximas.sort(porPrazo);
  atrasadas.sort(porPrazo);

  // 3) Mesmo formato de antes: a tela do dashboard não muda.
  return {
    geradoEm: agora.toISOString(),
    criterios: { emAberto: STATUS_EM_ABERTO, proximasDoPrazoDias: dias },
    total: linhas.length,
    porStatus,
    porPrioridade,
    porTipo,
    criticasEmAberto: { total: criticas.length, demandas: criticas },
    proximasDoPrazo: { total: proximas.length, demandas: proximas },
    atrasadas: { total: atrasadas.length, demandas: atrasadas }
  };
}
