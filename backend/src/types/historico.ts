/* ==========================================================================
   Autor: João Vitor Iha
   Arquivo: backend/src/types/historico.ts
   Projeto: DevTrack | PI-II-TIME28
   Objetivo: formato de um registro do histórico da demanda (Reunião 5).

   Cada mudança na demanda vira uma linha no histórico. Deixei o campo
   "campo" genérico pra servir também pra edição de prioridade, prazo etc.
   ========================================================================== */

export interface Historico {
  id: number;
  demandaId: number;
  usuarioId: number; // quem fez a alteração
  campo: string; // o que mudou, ex.: 'status'
  valorAnterior: string | null;
  valorNovo: string | null;
  comentario: string | null; // comentário da atualização ou motivo do cancelamento
  horas: number | null; // horas trabalhadas, quando tiver
  dataApontamento: string | null; // dia das horas, no formato AAAA-MM-DD
  dataHora: string; // quando foi registrado, quem coloca é o servidor
}

// o que precisa mandar pra registrar: o id e a data/hora o repository gera
export interface NovoHistorico {
  demandaId: number;
  usuarioId: number;
  campo: string;
  valorAnterior: string | null;
  valorNovo: string | null;
  comentario?: string | null;
  horas?: number | null;
  dataApontamento?: string | null;
}
