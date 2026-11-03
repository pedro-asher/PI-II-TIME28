/* ==========================================================================
   Autor: Bruno Duarte Locatelli
   Arquivo: backend/src/repositories/feriados.repository.ts
   Projeto: DevTrack | PI-II-TIME28
   Objetivo: busca os feriados nacionais na BrasilAPI e responde se uma data
   é dia útil. Usado pela rota /feriados e pelo Dashboard ("próximas do
   prazo" em dias úteis) e pode ser usado na edição de prazo.

   Fonte: https://brasilapi.com.br/api/feriados/v1/{ano}
     - gratuita, sem chave, devolve [{ date, name, type }].
     - a BrasilAPI aceita anos de 1900 a 2199.

   Cache: cada ano consultado fica guardado em memória enquanto o servidor
   roda, então a API externa é chamada no máximo uma vez por ano consultado.
   Se a BrasilAPI estiver fora do ar e o ano não estiver no cache, lança
   ErroFonteFeriados (a rota transforma em 502).
   ========================================================================== */

import type { Feriado, VerificacaoData } from '../types/feriado.js';

const URL_BRASILAPI = 'https://brasilapi.com.br/api/feriados/v1';
const TEMPO_LIMITE_MS = 5000;

export const ANO_MINIMO = 1900;
export const ANO_MAXIMO = 2199;

/** Erro de quando não foi possível obter os feriados na fonte externa. */
export class ErroFonteFeriados extends Error {}

const cache = new Map<number, Feriado[]>();

interface FeriadoBrasilApi {
  date: string;
  name: string;
  type: string;
}

/** Lista os feriados nacionais de um ano, em ordem de data. */
export async function listarFeriados(ano: number): Promise<Feriado[]> {
  const emCache = cache.get(ano);
  if (emCache) return emCache;

  let resposta: Response;
  try {
    resposta = await fetch(`${URL_BRASILAPI}/${ano}`, {
      signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
    });
  } catch {
    throw new ErroFonteFeriados('Não foi possível consultar a BrasilAPI.');
  }

  if (!resposta.ok) {
    throw new ErroFonteFeriados(`BrasilAPI respondeu com status ${resposta.status}.`);
  }

  const dados = (await resposta.json()) as FeriadoBrasilApi[];
  const feriados: Feriado[] = dados
    .map((f) => ({ data: f.date, nome: f.name, tipo: f.type }))
    .sort((a, b) => a.data.localeCompare(b.data));

  cache.set(ano, feriados);
  return feriados;
}

/** Converte "AAAA-MM-DD" em Date (meio-dia UTC, evita erro de fuso). */
function paraDate(data: string): Date {
  return new Date(`${data}T12:00:00Z`);
}

/** Converte Date em "AAAA-MM-DD". */
function paraTexto(data: Date): string {
  return data.toISOString().slice(0, 10);
}

/** Diz se a data (AAAA-MM-DD, já validada) é feriado, fim de semana ou dia útil. */
export async function verificarData(data: string): Promise<VerificacaoData> {
  const ano = Number(data.slice(0, 4));
  const feriados = await listarFeriados(ano);
  const feriado = feriados.find((f) => f.data === data);

  const diaSemana = paraDate(data).getUTCDay(); // 0 = domingo, 6 = sábado
  const fimDeSemana = diaSemana === 0 || diaSemana === 6;

  return {
    data,
    feriado: Boolean(feriado),
    nome: feriado ? feriado.nome : null,
    fimDeSemana,
    diaUtil: !feriado && !fimDeSemana,
  };
}

/**
 * Conta os dias úteis depois de `inicio` até `fim` (inclusive).
 * Ex.: de sexta a segunda (sem feriado) = 1. Se fim <= inicio, devolve 0.
 * Útil para o Dashboard: "prazo em até N dias úteis".
 */
export async function contarDiasUteis(inicio: string, fim: string): Promise<number> {
  const atual = paraDate(inicio);
  const final = paraDate(fim);
  let total = 0;

  while (atual < final) {
    atual.setUTCDate(atual.getUTCDate() + 1);
    const verificacao = await verificarData(paraTexto(atual));
    if (verificacao.diaUtil) total++;
  }
  return total;
}
