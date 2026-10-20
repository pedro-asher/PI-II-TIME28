/* ==========================================================================
   Autor: Thiago V Cosmo
   Arquivo: backend/src/app.ts
   Projeto: DevTrack | PI-II-TIME28
   Objetivo: montar e configurar a aplicação Express (Reunião 3, item 2.2).

   A aplicação fica separada do arquivo que sobe o servidor (server.ts) de
   propósito: assim dá para importar a app em testes automatizados sem abrir
   porta nenhuma. É a organização mínima que o documento pede em
   "organizar os arquivos básicos do backend".

   Reunião 4: corpo com JSON malformado passa a responder 400 (dados
   inválidos) em vez de cair no 500 do tratador de erros.
   ========================================================================== */

import express, {
  type Application,
  type NextFunction,
  type Request,
  type Response
} from 'express';

import rotas from './routes/index.routes.js';

/**
 * Erro com status 4xx é falha de quem chamou a API, não do servidor. É o que
 * o express.json() gera ao ler o corpo: JSON malformado chega ao tratador com
 * status 400 (type 'entity.parse.failed') e corpo grande demais com 413.
 */
function ehErroDoCliente(erro: unknown): erro is { status: number; type?: unknown } {
  return (
    typeof erro === 'object' &&
    erro !== null &&
    'status' in erro &&
    typeof erro.status === 'number' &&
    erro.status >= 400 &&
    erro.status < 500
  );
}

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
    // Ex.: POST /login com corpo {"email": "x", } (vírgula sobrando). Sem este
    // desvio, quem chamou receberia 500 por um erro que é dele.
    if (ehErroDoCliente(erro)) {
      res.status(erro.status).json({
        erro: erro.type === 'entity.parse.failed'
          ? 'JSON malformado no corpo da requisição.'
          : 'Requisição inválida.'
      });
      return;
    }

    console.error('[DevTrack] Erro não tratado:', erro);
    res.status(500).json({ erro: 'Erro interno do servidor' });
  });

  return app;
}
