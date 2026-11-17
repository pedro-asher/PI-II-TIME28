/* ==========================================================================
   Autor: Thiago V Cosmo
   Arquivo: backend/src/config/env.ts
   Projeto: DevTrack | PI-II-TIME28
   Objetivo: centralizar a configuração de ambiente do servidor (Reunião 3,
   item 2.2 — "definir uma porta de execução").

   Por que existe um arquivo só para isso: a porta é lida em um único lugar e
   validada uma única vez. Se o valor vier errado, o servidor falha na
   inicialização com mensagem clara, em vez de subir numa porta inesperada.

   Reunião 5 (banco de dados): este arquivo também carrega o backend/.env e
   lê os dados de acesso ao Oracle (DB_USER, DB_PASSWORD e
   DB_CONNECT_STRING). O .env não vai para o Git: cada integrante cria o seu
   copiando o backend/.env.example. Quem usa esses dados é config/database.ts.
   ========================================================================== */

import { existsSync } from 'node:fs';
import path from 'node:path';

/**
 * Caminho do backend/.env. Calculado a partir deste arquivo depois de
 * compilado (backend/dist/config/env.js -> ../../.env), então funciona de
 * qualquer pasta em que o npm start for rodado.
 */
export const ARQUIVO_ENV = path.resolve(__dirname, '..', '..', '.env');

// Carrega o .env no process.env antes de qualquer leitura abaixo. Variável
// já definida no terminal (ex.: PORT=4000 npm start) vale mais que a do
// arquivo. Sem .env, o servidor segue só com as variáveis do terminal.
if (existsSync(ARQUIVO_ENV)) {
  process.loadEnvFile(ARQUIVO_ENV);
}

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

/** Lê uma variável de texto. Ausente, vazia ou só com espaços vira undefined. */
function lerTexto(nome: string): string | undefined {
  const valor = process.env[nome];
  return valor === undefined || valor.trim() === '' ? undefined : valor.trim();
}

/**
 * Dados de acesso ao Oracle. O que não estiver no .env fica undefined:
 * quem decide o que fazer é config/database.ts, que avisa qual variável faltou.
 * A senha não passa por trim: espaço também é caractere de senha.
 */
function lerBanco() {
  const senha = process.env.DB_PASSWORD;

  return {
    usuario: lerTexto('DB_USER'),
    senha: senha === undefined || senha === '' ? undefined : senha,
    stringConexao: lerTexto('DB_CONNECT_STRING'),
    /** Pasta do Oracle Instant Client. Só para o modo Thick (ver database.ts). */
    pastaClienteOracle: lerTexto('ORACLE_CLIENT_DIR')
  };
}

/** Configuração de ambiente, resolvida uma vez no carregamento do módulo. */
export const ambiente = {
  porta: lerPorta(),
  nodeEnv: process.env.NODE_ENV ?? 'development',
  banco: lerBanco()
} as const;
