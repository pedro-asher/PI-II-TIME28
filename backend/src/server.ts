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

   Reunião 5: antes de abrir a porta, conecta ao Oracle (config/database.ts)
   com os dados do backend/.env. Se o banco não responder, o servidor sobe
   mesmo assim e mostra o motivo no terminal: as telas abrem, e o que
   depende do banco responde 503 até a conexão voltar.
   ========================================================================== */

// env.js primeiro, de propósito: ele carrega o backend/.env antes de os
// outros módulos lerem o process.env (ex.: SESSAO_SEGREDO em seguranca/token.ts).
import { ambiente } from './config/env.js';
import { criarApp } from './app.js';
import { descreverDestino, encerrarBanco, explicarErroBanco, iniciarBanco } from './config/database.js';

async function iniciar(): Promise<void> {
  try {
    await iniciarBanco();
    console.log('[DevTrack] Oracle conectado em ' + descreverDestino());
  } catch (erro) {
    console.error('[DevTrack] ATENÇÃO: sem conexão com o Oracle — ' + explicarErroBanco(erro));
    console.error('[DevTrack] O servidor sobe mesmo assim; o que usa o banco responde 503. ' +
      'Diagnóstico completo: npm run db:testar');
  }

  const app = criarApp();

  const servidor = app.listen(ambiente.porta, () => {
    console.log('[DevTrack] Servidor no ar em http://localhost:' + ambiente.porta);
    console.log('[DevTrack] Ambiente: ' + ambiente.nodeEnv + ' | Node ' + process.version);
    console.log('[DevTrack] Verificação rápida: GET /, GET /api/status e GET /api/status/banco');
  });

  // Encerramento limpo: fecha as conexões abertas antes de sair, para o
  // Ctrl+C na demonstração não deixar a porta presa nem sessões no Oracle.
  for (const sinal of ['SIGINT', 'SIGTERM'] as const) {
    process.on(sinal, () => {
      console.log('\n[DevTrack] ' + sinal + ' recebido — encerrando o servidor...');
      servidor.close(() => {
        encerrarBanco().finally(() => process.exit(0));
      });
    });
  }
}

void iniciar();
