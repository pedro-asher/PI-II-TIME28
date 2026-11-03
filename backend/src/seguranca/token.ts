/* ==========================================================================
   Autor: Thiago V Cosmo
   Arquivo: backend/src/seguranca/token.ts
   Projeto: DevTrack | PI-II-TIME28
   Objetivo: emitir e conferir o token de sessão devolvido pelo POST /login
   (Reunião 5, item 2.2 — Aluno 1: "mantém o usuário autenticado ao navegar
   pelo sistema").

   Como funciona (sem biblioteca externa, só node:crypto):
     token = <dados em base64url> . <assinatura HMAC-SHA256 em base64url>
   Os dados guardam só o id do usuário e a validade. A assinatura usa um
   segredo que existe apenas no servidor: se alguém alterar o id ou a validade
   no navegador, a assinatura deixa de bater e o token é recusado.

   O token não carrega nome nem perfil de propósito: a cada requisição o
   middleware busca o usuário pelo id, então uma troca de perfil no banco vale
   na hora, sem esperar o token vencer.

   Segredo: variável SESSAO_SEGREDO. Sem ela, o servidor sorteia um segredo
   ao subir — prático em desenvolvimento, com o efeito colateral (aceitável
   aqui) de que reiniciar o servidor encerra as sessões abertas.
   ========================================================================== */

import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

/** Validade do token: 8 horas, uma jornada de trabalho. */
export const VALIDADE_TOKEN_MS = 8 * 60 * 60 * 1000;

/** Segredo da assinatura, resolvido uma vez no carregamento do módulo. */
const SEGREDO: Buffer = lerSegredo();

function lerSegredo(): Buffer {
  const configurado = process.env.SESSAO_SEGREDO;

  if (configurado === undefined || configurado.trim() === '') {
    return randomBytes(32);
  }
  // Segredo curto é fácil de adivinhar por força bruta: melhor falhar ao subir.
  if (configurado.length < 32) {
    throw new Error('Variável SESSAO_SEGREDO muito curta: use pelo menos 32 caracteres.');
  }
  return Buffer.from(configurado, 'utf8');
}

/** Conteúdo assinado dentro do token. */
interface DadosToken {
  /** id do usuário autenticado */
  id: number;
  /** validade, em milissegundos desde 1970 (Date.now()) */
  exp: number;
}

function assinar(dadosCodificados: string): string {
  return createHmac('sha256', SEGREDO).update(dadosCodificados).digest('base64url');
}

/** Gera o token de um usuário. Devolve também a validade, para a resposta da API. */
export function emitirToken(idUsuario: number): { token: string; expiraEm: Date } {
  const exp = Date.now() + VALIDADE_TOKEN_MS;
  const dados: DadosToken = { id: idUsuario, exp };
  const dadosCodificados = Buffer.from(JSON.stringify(dados), 'utf8').toString('base64url');

  return {
    token: dadosCodificados + '.' + assinar(dadosCodificados),
    expiraEm: new Date(exp)
  };
}

/**
 * Confere assinatura e validade. Devolve o id do usuário quando o token é
 * válido e undefined em qualquer outro caso (malformado, adulterado, vencido).
 * Quem chama não precisa saber o motivo: para o usuário, todos viram
 * "sessão inválida ou expirada".
 */
export function conferirToken(token: string): number | undefined {
  const partes = token.split('.');
  if (partes.length !== 2) { return undefined; }

  const [dadosCodificados, assinatura] = partes as [string, string];

  // Comparação em tempo constante, como na senha do POST /login.
  const esperada = Buffer.from(assinar(dadosCodificados));
  const recebida = Buffer.from(assinatura);
  if (esperada.length !== recebida.length || !timingSafeEqual(esperada, recebida)) {
    return undefined;
  }

  let dados: unknown;
  try {
    dados = JSON.parse(Buffer.from(dadosCodificados, 'base64url').toString('utf8'));
  } catch {
    return undefined;
  }

  if (
    typeof dados !== 'object' || dados === null ||
    !('id' in dados) || !('exp' in dados) ||
    !Number.isInteger(dados.id) || typeof dados.exp !== 'number'
  ) {
    return undefined;
  }

  if (dados.exp <= Date.now()) { return undefined; }

  return dados.id as number;
}
