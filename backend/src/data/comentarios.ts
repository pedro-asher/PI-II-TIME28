/* ==========================================================================
   Autor: João Vitor Iha
   Arquivo: backend/src/data/comentarios.ts
   Projeto: DevTrack | PI-II-TIME28
   Objetivo: comentários de teste guardados na memória (Reunião 4).

   demandaId é o id da demanda (data/demandas.ts) e usuarioId é quem
   escreveu (data/usuarios.ts). Deixei a demanda 4 sem comentário de
   propósito, pra testar a lista vazia.
   ========================================================================== */

import type { Comentario } from '../types/comentario.js';

export const comentarios: Comentario[] = [
  {
    id: 1,
    demandaId: 1,
    usuarioId: 4,
    texto: 'Consegui reproduzir: o erro acontece quando o e-mail tem letra maiúscula.',
    dataHora: '2026-09-02T09:30:00.000Z'
  },
  {
    id: 2,
    demandaId: 1,
    usuarioId: 1,
    texto: 'Prioridade máxima, todo mundo usa o login.',
    dataHora: '2026-09-02T11:00:00.000Z'
  },
  {
    id: 3,
    demandaId: 2,
    usuarioId: 5,
    texto: 'Tela pronta, falta validar o CPF.',
    dataHora: '2026-10-10T09:00:00.000Z'
  },
  {
    id: 4,
    demandaId: 3,
    usuarioId: 2,
    texto: 'Imagens comprimidas, mandei para revisão.',
    dataHora: '2026-10-14T16:20:00.000Z'
  },
  {
    id: 5,
    demandaId: 7,
    usuarioId: 3,
    texto: 'Camila, o prazo é dia 23. Precisa de ajuda?',
    dataHora: '2026-10-15T10:00:00.000Z'
  },
  {
    id: 6,
    demandaId: 7,
    usuarioId: 5,
    texto: 'Achei a causa: limite de linhas na consulta. Já estou corrigindo.',
    dataHora: '2026-10-16T11:45:00.000Z'
  }
];
