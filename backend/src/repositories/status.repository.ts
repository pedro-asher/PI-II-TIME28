/* ==========================================================================
   Autor: João Vitor Iha
   Arquivo: backend/src/repositories/status.repository.ts
   Projeto: DevTrack | PI-II-TIME28
   Objetivo: função que muda o status da demanda (Reunião 5). Quando o banco
   entrar, aqui vira um UPDATE e as rotas continuam iguais.
   ========================================================================== */

import { demandas } from '../data/demandas.js';
import type { Status } from '../types/demanda.js';

// troca o status e atualiza a data da última alteração
export async function alterarStatus(id: number, novoStatus: Status) {
  const demanda = demandas.find((d) => d.id === id);

  // se não achou, devolve undefined
  if (demanda === undefined) {
    return undefined;
  }

  demanda.status = novoStatus;
  demanda.dataAtualizacao = new Date().toISOString();
  return demanda;
}
