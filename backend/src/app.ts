/* ==========================================================================
   Autor: Thiago V Cosmo
   Arquivo: backend/src/app.ts
   Projeto: DevTrack | PI-II-TIME28
   Objetivo: montar e configurar a aplicação Express (Reunião 3, item 2.2).

   A aplicação fica separada do arquivo que sobe o servidor (server.ts) de
   propósito: assim dá para importar a app em testes automatizados sem abrir
   porta nenhuma. É a organização mínima que o documento pede em
   "organizar os arquivos básicos do backend".
   ========================================================================== */

import express, {
  type Application,
  type NextFunction,
  type Request,
  type Response
} from 'express';

import rotas from './routes/index.routes.js';

export function criarApp(): Application {
  const app = express();

  // Não anunciar a tecnologia do servidor no cabeçalho HTTP.
  app.disable('x-powered-by');

  // Leitura de corpo JSON — já deixa pronto para os POST das próximas etapas.
  app.use(express.json());

  // Rotas da aplicação.
  app.use(rotas);

  // Qualquer caminho não atendido acima cai aqui: 404 em JSON, nunca HTML.
  app.use((req: Request, res: Response) => {
    res.status(404).json({
      erro: 'Rota não encontrada',
      caminho: req.originalUrl
    });
  });

  // Tratador de erros. Precisa dos QUATRO parâmetros: é assim que o Express
  // distingue um tratador de erro de um middleware comum.
  app.use((erro: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error('[DevTrack] Erro não tratado:', erro);
    res.status(500).json({ erro: 'Erro interno do servidor' });
  });

  return app;
}
