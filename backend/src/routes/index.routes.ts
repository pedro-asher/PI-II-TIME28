/* ==========================================================================
   Autor: Thiago V Cosmo
   Arquivo: backend/src/routes/index.routes.ts
   Projeto: DevTrack | PI-II-TIME28
   Objetivo: rotas básicas que comprovam que o servidor está no ar
   (Reunião 3, item 2.2 — "demonstrar uma resposta simples que comprove
   que ele está funcionando").

   As rotas de negócio (demandas, autenticação, usuários) entram nas próximas
   etapas, cada uma em seu próprio arquivo dentro desta pasta.
   ========================================================================== */

import { Router, type Request, type Response } from 'express';
import { ambiente } from '../config/env.js';

const rotas = Router();

/** Momento em que o processo carregou as rotas — usado como "no ar desde". */
const iniciadoEm = new Date();

/**
 * GET /
 * Resposta de verificação: identifica o sistema e confirma a execução.
 */
rotas.get('/', (_req: Request, res: Response) => {
  res.json({
    sistema: 'DevTrack — Sistema de Acompanhamento de Demandas',
    equipe: 'PI-II-TIME28',
    disciplina: 'Projeto Integrador II — Engenharia de Software — PUC-Campinas',
    status: 'servidor em execução',
    ambiente: ambiente.nodeEnv,
    porta: ambiente.porta,
    node: process.version,
    iniciadoEm: iniciadoEm.toISOString()
  });
});

/**
 * GET /api/status
 * Health check enxuto, no formato que o frontend vai consumir mais adiante.
 */
rotas.get('/api/status', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    tempoNoArSegundos: Math.floor(process.uptime()),
    horario: new Date().toISOString()
  });
});

export default rotas;
