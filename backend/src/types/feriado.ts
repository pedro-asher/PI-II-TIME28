/* ==========================================================================
   Autor: Bruno Duarte Locatelli
   Arquivo: backend/src/types/feriado.ts
   Projeto: DevTrack | PI-II-TIME28
   Objetivo: formato de um feriado nacional usado pela API de feriados.
   ========================================================================== */

export interface Feriado {
  /** Data no formato AAAA-MM-DD. */
  data: string;
  /** Nome do feriado, ex.: "Proclamação da República". */
  nome: string;
  /** Tipo informado pela fonte (ex.: "national"). */
  tipo: string;
}

export interface VerificacaoData {
  data: string;
  feriado: boolean;
  /** Nome do feriado, quando a data é feriado; senão null. */
  nome: string | null;
  fimDeSemana: boolean;
  /** true quando não é sábado, domingo nem feriado. */
  diaUtil: boolean;
}
