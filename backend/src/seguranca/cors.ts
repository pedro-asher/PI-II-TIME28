/* ==========================================================================
   Autor: Thiago V Cosmo
   Arquivo: backend/src/seguranca/cors.ts
   Projeto: DevTrack | PI-II-TIME28
   Objetivo: liberar o acesso do navegador à API quando as telas NÃO são
   abertas pelo próprio servidor (Reunião 5 — integração frontend/backend).

   O caminho recomendado é abrir as telas em http://localhost:3000/html/...
   (o servidor entrega html/, css/ e js/; ver app.ts): tela e API ficam na
   mesma origem e o navegador não exige CORS. Mas é comum abrir o HTML pelo
   Live Server do VS Code (http://127.0.0.1:5500) ou com dois cliques no
   arquivo (origem "null"). Nesses casos o navegador só deixa o fetch ler a
   resposta se a API autorizar a origem — é o que este middleware faz.

   Só origens locais são liberadas: um site qualquer da internet aberto no
   mesmo navegador não consegue chamar a API em nome do usuário.
   Sem dependência nova (pacote cors): são poucos cabeçalhos.
   ========================================================================== */

import type { NextFunction, Request, Response } from 'express';

/** http(s)://localhost:<porta> ou http(s)://127.0.0.1:<porta>. */
const ORIGEM_LOCAL = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d{1,5})?$/;

/** "null" é a origem que o navegador manda para páginas abertas como arquivo (file://). */
function origemPermitida(origem: string): boolean {
  return origem === 'null' || ORIGEM_LOCAL.test(origem);
}

export function cors(req: Request, res: Response, next: NextFunction): void {
  const origem = req.get('origin');

  if (origem !== undefined && origemPermitida(origem)) {
    res.set('Access-Control-Allow-Origin', origem);
    res.set('Vary', 'Origin');
    res.set('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    // Authorization: o token de sessão do login (js/sessao.js).
    res.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.set('Access-Control-Max-Age', '600');
  }

  // Pré-verificação (preflight) do navegador: responde aqui mesmo, antes das
  // rotas. Sem isto, o OPTIONS /login cairia no 405 da rota de login.
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  next();
}
