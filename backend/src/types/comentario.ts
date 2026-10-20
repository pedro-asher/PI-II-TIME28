/* ==========================================================================
   Autor: João Vitor Iha
   Arquivo: backend/src/types/comentario.ts
   Projeto: DevTrack | PI-II-TIME28
   Objetivo: formato de um comentário (Reunião 4).
   ========================================================================== */

export interface Comentario {
  id: number;
  demandaId: number;  // em qual demanda o comentário foi feito
  usuarioId: number;  // quem escreveu
  texto: string;
  dataHora: string;   // data e hora no formato ISO, quem coloca é o servidor
}
