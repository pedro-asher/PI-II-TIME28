/* ==========================================================================
   Autor: Thiago V Cosmo
   Arquivo: backend/src/routes/index.routes.ts
   Projeto: DevTrack | PI-II-TIME28
   Objetivo: rotas básicas que comprovam que o servidor está no ar
   (Reunião 3, item 2.2 — "demonstrar uma resposta simples que comprove
   que ele está funcionando").

   As rotas de negócio ficam cada uma em seu próprio arquivo dentro desta
   pasta e são registradas no fim deste arquivo (Reunião 4).
   ========================================================================== */

import { Router, type Request, type Response } from 'express';
import { ambiente } from '../config/env.js';
import rotasLogin from './login.routes.js';
import rotasUsuarios from './usuarios.routes.js';
import rotasDashboard from './dashboard.routes.js';
import rotasDemandas from './demandas.routes.js';
import rotasCadastro from './cadastro.routes.js';
import rotasDetalhes from './detalhes.routes.js';
import rotasFeriados from './feriados.routes.js';
import rotasStatus from './status.routes.js';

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

/* --------------------------------------------------------------------------
   Rotas de negócio (Reunião 4). Cada integrante registra aqui o router da
   sua tela, uma linha por arquivo, para os merges não conflitarem.
   -------------------------------------------------------------------------- */
rotas.use(rotasLogin);      // POST /login       — Aluno 1 (Login)
rotas.use(rotasUsuarios);   // GET  /usuarios    — Aluno 1 (Login)
rotas.use(rotasDashboard);  // GET  /dashboard   — Bruno (Dashboard)
rotas.use(rotasDemandas);   // GET  /demandas    — Aluno 3 (Listagem)
rotas.use(rotasCadastro);   // GET  /projetos e POST /demandas — Aluno 4 (Cadastro)
rotas.use(rotasDetalhes);   // GET  /demandas/:id e /demandas/:id/comentarios — Aluno 5 (Detalhes)
rotas.use(rotasFeriados);   // GET  /feriados e /feriados/verificar — Bruno (Feriados)
rotas.use(rotasStatus);     // status, cancelamento e histórico — João (Detalhes)

export default rotas;
