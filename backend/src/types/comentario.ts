/* ==========================================================================
   Autor: João Vitor Iha
   Arquivo: backend/src/types/comentario.ts
   Projeto: DevTrack | PI-II-TIME28
   Objetivo: formato de um comentário de demanda (Reunião 4).
   ========================================================================== */

export interface Comentario {
  id: number;
  demandaId: number;  // demanda em que o comentário foi feito
  usuarioId: number;  // quem escreveu
  texto: string;
  dataHora: string;   // formato ISO, sempre definido pelo servidor
}
