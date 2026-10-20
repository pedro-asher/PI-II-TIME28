/* ==========================================================================
   Autor: Bruno Duarte Locatelli
   Arquivo: backend/src/routes/dashboard.routes.ts
   Projeto: DevTrack | PI-II-TIME28
   Objetivo: GET /dashboard, os indicadores resumidos da tela de Dashboard
   (Reunião 4, item 2.2 — parte individual do Bruno).

   Devolve: total de demandas; quantidade por status, por prioridade e por
   tipo; críticas em aberto; próximas do prazo; e atrasadas.
   Os critérios de "em aberto" e "próximas do prazo" estão explicados em
   repositories/dashboard.repository.ts.

   Parâmetro opcional na URL:
     /dashboard?dias=14   -> "próximas do prazo" passa a olhar 14 dias
   Aceita um número inteiro de 1 a 90. Sem o parâmetro, vale 7.

   Respostas:
     200 { geradoEm, criterios, total, porStatus, porPrioridade, porTipo,
           criticasEmAberto, proximasDoPrazo, atrasadas }
     400 dias inválido (não é inteiro, fora de 1–90 ou repetido na URL)
     405 qualquer outro método em /dashboard (o dashboard só é consultado)
   ========================================================================== */

import { Router, type Request, type Response } from 'express';
import { DIAS_PADRAO, obterDashboard } from '../repositories/dashboard.repository.js';

const rotas = Router();

/* Limites do parâmetro ?dias=. 90 dias (um trimestre) já não é mais
   "próximo do prazo"; acima disso o indicador perde o sentido. */
const DIAS_MINIMO = 1;
const DIAS_MAXIMO = 90;

/**
 * GET /dashboard
 * GET /dashboard?dias=<1 a 90>
 */
rotas.get('/dashboard', async (req: Request, res: Response) => {
  const { dias } = req.query;
  let diasEscolhidos = DIAS_PADRAO;

  // Só valida se o parâmetro veio e não está vazio.
  if (dias !== undefined && dias !== '') {
    // ?dias=7&dias=10 chega como lista: aceitamos um valor só.
    if (typeof dias !== 'string') {
      res.status(400).json({ erro: 'Informe um único valor no parâmetro dias.' });
      return;
    }

    // /^\d+$/ garante só dígitos: recusa "7.5", "-3", "abc" e "7dias".
    const numero = Number(dias);
    if (!/^\d+$/.test(dias) || numero < DIAS_MINIMO || numero > DIAS_MAXIMO) {
      res.status(400).json({
        erro: `Parâmetro dias inválido: "${dias}". Use um número inteiro de ${DIAS_MINIMO} a ${DIAS_MAXIMO}.`
      });
      return;
    }

    diasEscolhidos = numero;
  }

  const dashboard = await obterDashboard(diasEscolhidos);
  res.status(200).json(dashboard);
});

/** Outros métodos em /dashboard: 405 com o cabeçalho Allow (mesmo padrão de /usuarios). */
rotas.all('/dashboard', (_req: Request, res: Response) => {
  res.set('Allow', 'GET, HEAD');
  res.status(405).json({ erro: 'Método não permitido. Use GET /dashboard.' });
});

export default rotas;
