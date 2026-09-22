/* ==========================================================================
   Autor: Thiago V Cosmo
   Arquivo: backend/src/config/env.ts
   Projeto: DevTrack | PI-II-TIME28
   Objetivo: centralizar a configuração de ambiente do servidor (Reunião 3,
   item 2.2 — "definir uma porta de execução").

   Por que existe um arquivo só para isso: a porta é lida em um único lugar e
   validada uma única vez. Se o valor vier errado, o servidor falha na
   inicialização com mensagem clara, em vez de subir numa porta inesperada.
   ========================================================================== */

/** Porta usada quando a variável de ambiente PORT não é informada. */
const PORTA_PADRAO = 3000;

/**
 * Lê a porta de PORT. Aceita ausência (usa o padrão) e rejeita qualquer
 * valor que não seja um inteiro dentro da faixa válida de portas TCP.
 */
function lerPorta(): number {
  const bruto = process.env.PORT;

  if (bruto === undefined || bruto.trim() === '') {
    return PORTA_PADRAO;
  }

  const numero = Number(bruto);

  if (!Number.isInteger(numero) || numero < 1 || numero > 65535) {
    throw new Error(
      `Variável PORT inválida: "${bruto}". Informe um número inteiro entre 1 e 65535.`
    );
  }

  return numero;
}

/** Configuração de ambiente, resolvida uma vez no carregamento do módulo. */
export const ambiente = {
  porta: lerPorta(),
  nodeEnv: process.env.NODE_ENV ?? 'development'
} as const;
