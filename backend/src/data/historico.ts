/* ==========================================================================
   Autor: João Vitor Iha
   Arquivo: backend/src/data/historico.ts
   Projeto: DevTrack | PI-II-TIME28
   Objetivo: histórico de teste guardado na memória (Reunião 5).

   demandaId é o id da demanda (data/demandas.ts) e usuarioId é quem fez a
   alteração (data/usuarios.ts). Os valores batem com o status atual de cada
   demanda de teste.
   ========================================================================== */

import type { Historico } from '../types/historico.js';

export const historico: Historico[] = [
  {
    id: 1,
    demandaId: 2,
    usuarioId: 5,
    campo: 'status',
    valorAnterior: 'Aberta',
    valorNovo: 'Em andamento',
    comentario: 'Comecei a montar a tela de cadastro.',
    horas: 2,
    dataApontamento: '2026-10-10',
    dataHora: '2026-10-10T09:00:00.000Z'
  },
  {
    id: 2,
    demandaId: 3,
    usuarioId: 2,
    campo: 'status',
    valorAnterior: 'Em andamento',
    valorNovo: 'Em revisão',
    comentario: 'Imagens comprimidas, mandei para revisão.',
    horas: 3.5,
    dataApontamento: '2026-10-14',
    dataHora: '2026-10-14T16:20:00.000Z'
  },
  {
    id: 3,
    demandaId: 6,
    usuarioId: 4,
    campo: 'status',
    valorAnterior: 'Aberta',
    valorNovo: 'Cancelada',
    comentario: 'O filtro por projeto já entrou junto com a listagem.',
    horas: null,
    dataApontamento: null,
    dataHora: '2026-09-02T10:30:00.000Z'
  }
];
