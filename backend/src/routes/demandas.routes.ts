/* ==========================================================================
   Autor: Pedro Asher Cavalheri e Silva
   Arquivo: backend/src/routes/demandas.routes.ts
   Projeto: DevTrack | PI-II-TIME28
   Objetivo: GET /demandas, a rota da tela de Listagem de Demandas
   (Reunião 4, item 2.2 — parte individual do Aluno 3).

   Todos os parâmetros são opcionais e podem ser combinados:
     /demandas?status=Aberta
     /demandas?prioridade=Crítica&tipo=Defeito
     /demandas?responsavel=4          (id do usuário)
     /demandas?projeto=1              (id do projeto)
     /demandas?busca=relatorio        (procura no título e na descrição)
     /demandas?ordenarPor=prazo&ordem=desc
   Maiúsculas e acentos não importam: ?prioridade=critica também vale.

   Respostas:
     200  { total, demandas: [...] }
     400  valor inválido em algum parâmetro, ou parâmetro repetido na URL
   ========================================================================== */

import { Router, type Request, type Response } from 'express';
import {
  CAMPOS_ORDENACAO,
  listarDemandas,
  normalizar,
  type CampoOrdenacao,
  type FiltrosDemanda
} from '../repositories/demandas.repository.js';
import {
  PRIORIDADES,
  STATUS,
  TIPOS,
  type Prioridade,
  type Status,
  type Tipo
} from '../types/demanda.js';

const rotas = Router();

/** Procura, numa lista de valores oficiais, o que corresponde ao texto da URL. */
function encontrar<T extends string>(lista: readonly T[], texto: string): T | undefined {
  const procurado = normalizar(texto);
  return lista.find((valor) => normalizar(valor) === procurado);
}

/** Converte o texto da URL num id: só aceita números inteiros positivos. */
function paraId(texto: string): number | undefined {
  const numero = Number(texto);
  return Number.isInteger(numero) && numero > 0 ? numero : undefined;
}

/**
 * GET /demandas
 */
rotas.get('/demandas', async (req: Request, res: Response) => {
  const filtros: FiltrosDemanda = {};

  // Cada parâmetro da URL é conferido em sequência. Ao primeiro inválido,
  // a rota responde 400 e para — igual ao padrão das rotas do Thiago.
  for (const [nome, valor] of Object.entries(req.query)) {
    // ?status=a&status=b chega como lista: um valor por parâmetro.
    if (typeof valor !== 'string') {
      res.status(400).json({ erro: 'Informe um único valor no parâmetro ' + nome + '.' });
      return;
    }

    // Parâmetro vazio (?status=) é ignorado, como se não tivesse sido enviado.
    if (valor.trim() === '') {
      continue;
    }

    if (nome === 'status') {
      const status = encontrar(STATUS, valor);
      if (status === undefined) {
        res.status(400).json({ erro: 'Status inválido: "' + valor + '".', statusValidos: STATUS });
        return;
      }
      filtros.status = status as Status;
    } else if (nome === 'prioridade') {
      const prioridade = encontrar(PRIORIDADES, valor);
      if (prioridade === undefined) {
        res.status(400).json({ erro: 'Prioridade inválida: "' + valor + '".', prioridadesValidas: PRIORIDADES });
        return;
      }
      filtros.prioridade = prioridade as Prioridade;
    } else if (nome === 'tipo') {
      const tipo = encontrar(TIPOS, valor);
      if (tipo === undefined) {
        res.status(400).json({ erro: 'Tipo inválido: "' + valor + '".', tiposValidos: TIPOS });
        return;
      }
      filtros.tipo = tipo as Tipo;
    } else if (nome === 'responsavel') {
      const id = paraId(valor);
      if (id === undefined) {
        res.status(400).json({ erro: 'O parâmetro responsavel deve ser o id numérico do usuário.' });
        return;
      }
      filtros.responsavelId = id;
    } else if (nome === 'projeto') {
      const id = paraId(valor);
      if (id === undefined) {
        res.status(400).json({ erro: 'O parâmetro projeto deve ser o id numérico do projeto.' });
        return;
      }
      filtros.projetoId = id;
    } else if (nome === 'busca') {
      filtros.busca = valor;
    } else if (nome === 'ordenarPor') {
      const campo = encontrar(CAMPOS_ORDENACAO, valor);
      if (campo === undefined) {
        res.status(400).json({ erro: 'Ordenação inválida: "' + valor + '".', camposValidos: CAMPOS_ORDENACAO });
        return;
      }
      filtros.ordenarPor = campo as CampoOrdenacao;
    } else if (nome === 'ordem') {
      const ordem = normalizar(valor);
      if (ordem !== 'asc' && ordem !== 'desc') {
        res.status(400).json({ erro: 'O parâmetro ordem aceita apenas asc ou desc.' });
        return;
      }
      filtros.ordem = ordem;
    } else {
      // Parâmetro desconhecido: avisa em vez de ignorar em silêncio.
      res.status(400).json({
        erro: 'Parâmetro desconhecido: "' + nome + '".',
        parametrosValidos: ['status', 'prioridade', 'tipo', 'responsavel', 'projeto', 'busca', 'ordenarPor', 'ordem']
      });
      return;
    }
  }

  const demandas = await listarDemandas(filtros);
  res.status(200).json({ total: demandas.length, demandas });
});

export default rotas;