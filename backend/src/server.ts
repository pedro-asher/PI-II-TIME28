/* ==========================================================================
   Autor: Thiago V Cosmo
   Arquivo: backend/src/server.ts
   Projeto: DevTrack | PI-II-TIME28
   Objetivo: ponto de entrada do backend (Reunião 3, item 2.2 —
   "criar um ponto de entrada para o servidor").

   Como executar:
     npm install
     npm start            -> compila o TypeScript e sobe em http://localhost:3000
     PORT=4000 npm start  -> sobe em outra porta
   ========================================================================== */

import { criarApp } from './app.js';
import { ambiente } from './config/env.js';

const app = criarApp();

const servidor = app.listen(ambiente.porta, () => {
  console.log('[DevTrack] Servidor no ar em http://localhost:' + ambiente.porta);
  console.log('[DevTrack] Ambiente: ' + ambiente.nodeEnv + ' | Node ' + process.version);
  console.log('[DevTrack] Verificação rápida: GET / e GET /api/status');
});

// Encerramento limpo: fecha as conexões abertas antes de sair, para o
// Ctrl+C na demonstração não deixar a porta presa.
for (const sinal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(sinal, () => {
    console.log('\n[DevTrack] ' + sinal + ' recebido — encerrando o servidor...');
    servidor.close(() => process.exit(0));
  });
}
