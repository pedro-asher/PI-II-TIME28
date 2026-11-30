// Autor exclusivo: Breno Rogeri Miquelino
/* ========================================================================
   Autor: Breno Rogeri Miquelino
   Arquivo: backend/src/routes/cadastro.routes.ts
   ======================================================================== */

import { Router, type Request, type Response } from 'express';
import {
  buscarDemandaParaEdicao,
  atualizarDemanda,
  criarDemanda,
  listarProjetos,
  resolverProjetoId,
  usuarioExiste
} from '../repositories/cadastro.repository.js';
import { ErroFonteFeriados, verificarData } from '../repositories/feriados.repository.js';
import { registrarHistorico } from '../repositories/historico.repository.js';
import { exigirLogin, exigirPerfil, usuarioLogado } from '../seguranca/autenticacao.js';
import { PRIORIDADES, TIPOS, type Prioridade, type Tipo } from '../types/demanda.js';

/* Permissões (Documento de Visão, item 2.1 — THIAGO, perfis e permissões):
   criar demanda, atribuir/alterar responsável, alterar prioridade e alterar
   prazo são ações do Administrador e do Líder de Projeto. O Membro da Equipe
   não pode fazer nenhuma delas — a API recusa com 403, não só esconde botão. */
const PODE_GERENCIAR_DEMANDA = ['Administrador', 'Líder de Projeto'] as const;

const rotas = Router();

function pertenceALista<T extends readonly string[]>(valor: unknown, lista: T): valor is T[number] {
  return typeof valor === 'string' && lista.includes(valor);
}

function paraId(valor: unknown): number | undefined {
  const id = typeof valor === 'number' ? valor : typeof valor === 'string' ? Number(valor) : NaN;
  return Number.isSafeInteger(id) && id > 0 ? id : undefined;
}

function prazoValido(valor: unknown): valor is string {
  if (typeof valor !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) {
    return false;
  }

  const data = new Date(`${valor}T00:00:00.000Z`);
  return !Number.isNaN(data.getTime()) && data.toISOString().slice(0, 10) === valor;
}

async function prazoNaoEhFeriado(prazo: string, res: Response): Promise<boolean> {
  try {
    const verificacao = await verificarData(prazo);
    if (verificacao.feriado) {
      res.status(400).json({
        erro: `O prazo ${prazo} cai no feriado "${verificacao.nome}". Escolha um dia que não seja feriado.`
      });
      return false;
    }
    return true;
  } catch (erro) {
    if (erro instanceof ErroFonteFeriados) {
      res.status(502).json({ erro: 'Não foi possível validar o prazo porque o serviço de feriados está indisponível.' });
      return false;
    }
    throw erro;
  }
}

rotas.get('/projetos', async (_req: Request, res: Response) => {
  res.status(200).json(await listarProjetos());
});

rotas.post('/demandas', exigirLogin, exigirPerfil(...PODE_GERENCIAR_DEMANDA), async (req: Request, res: Response) => {
  const corpo: unknown = req.body;
  if (typeof corpo !== 'object' || corpo === null || Array.isArray(corpo)) {
    res.status(400).json({ erro: 'O corpo da requisição deve ser um objeto JSON.' });
    return;
  }

  const dados = corpo as Record<string, unknown>;
  const titulo = typeof dados.titulo === 'string' ? dados.titulo.trim() : '';
  const descricao = typeof dados.descricao === 'string' ? dados.descricao.trim() : '';
  const projetoInformado = dados.projeto ?? dados.projetoId;
  if (!titulo || !descricao || dados.tipo === undefined || dados.prioridade === undefined || projetoInformado === undefined) {
    res.status(400).json({ erro: 'Informe os campos obrigatórios: titulo, descricao, tipo, prioridade e projeto.' });
    return;
  }

  if (!pertenceALista(dados.tipo, TIPOS)) {
    res.status(400).json({ erro: 'Tipo inválido.', tiposValidos: TIPOS });
    return;
  }

  if (!pertenceALista(dados.prioridade, PRIORIDADES)) {
    res.status(400).json({ erro: 'Prioridade inválida.', prioridadesValidas: PRIORIDADES });
    return;
  }

  const projetoId = await resolverProjetoId(projetoInformado);
  if (projetoId === undefined) {
    res.status(400).json({ erro: 'O projeto informado não existe. Informe o ID ou o nome de um projeto cadastrado.' });
    return;
  }

  const responsavelInformado = dados.responsavel ?? dados['responsável'];
  let responsavelId: number | null = null;
  if (responsavelInformado !== undefined && responsavelInformado !== null && responsavelInformado !== '') {
    responsavelId = paraId(responsavelInformado) ?? null;
    if (responsavelId === null || !(await usuarioExiste(responsavelId))) {
      res.status(400).json({ erro: 'O responsável informado não existe. Informe o ID de um usuário cadastrado.' });
      return;
    }
  }

  let prazoFinalizacao: string | null = null;
  if (dados.prazo !== undefined && dados.prazo !== null && dados.prazo !== '') {
    if (!prazoValido(dados.prazo)) {
      res.status(400).json({ erro: 'O prazo deve ser uma data válida no formato AAAA-MM-DD.' });
      return;
    }
    if (!(await prazoNaoEhFeriado(dados.prazo, res))) {
      return;
    }
    prazoFinalizacao = dados.prazo;
  }

  const demanda = await criarDemanda({
    titulo,
    descricao,
    tipo: dados.tipo as Tipo,
    prioridade: dados.prioridade as Prioridade,
    projetoId,
    responsavelId,
    prazoFinalizacao
  });

  res.status(201).json(demanda);
});

// Atualiza os campos editáveis; autenticação identifica o autor do histórico.
async function atualizarDemandaRota(req: Request, res: Response): Promise<void> {
  const id = paraId(req.params.id);
  if (id === undefined) {
    res.status(400).json({ erro: 'Informe um ID numérico válido para a demanda.' });
    return;
  }

  const corpo: unknown = req.body;
  if (typeof corpo !== 'object' || corpo === null || Array.isArray(corpo)) {
    res.status(400).json({ erro: 'O corpo da requisição deve ser um objeto JSON.' });
    return;
  }

  const dados = corpo as Record<string, unknown>;
  if (dados.responsavelId === undefined || dados.prioridade === undefined || dados.prazoFinalizacao === undefined) {
    res.status(400).json({ erro: 'Informe responsavelId, prioridade e prazoFinalizacao.' });
    return;
  }

  if (!pertenceALista(dados.prioridade, PRIORIDADES)) {
    res.status(400).json({ erro: 'Prioridade inválida.', prioridadesValidas: PRIORIDADES });
    return;
  }

  let responsavelId: number | null = null;
  if (dados.responsavelId !== null && dados.responsavelId !== '') {
    responsavelId = paraId(dados.responsavelId) ?? null;
    if (responsavelId === null || !(await usuarioExiste(responsavelId))) {
      res.status(400).json({ erro: 'O responsável informado não existe. Informe um ID de usuário cadastrado ou null.' });
      return;
    }
  }

  let prazoFinalizacao: string | null = null;
  if (dados.prazoFinalizacao !== null && dados.prazoFinalizacao !== '') {
    if (!prazoValido(dados.prazoFinalizacao)) {
      res.status(400).json({ erro: 'O prazo deve ser uma data válida no formato AAAA-MM-DD ou null.' });
      return;
    }
    if (!(await prazoNaoEhFeriado(dados.prazoFinalizacao, res))) {
      return;
    }
    prazoFinalizacao = dados.prazoFinalizacao;
  }

  const demandaAtual = await buscarDemandaParaEdicao(id);
  if (demandaAtual === undefined) {
    res.status(404).json({ erro: 'Demanda não encontrada.' });
    return;
  }

  const valoresAnteriores = {
    responsavelId: demandaAtual.responsavelId,
    prioridade: demandaAtual.prioridade,
    prazoFinalizacao: demandaAtual.prazoFinalizacao
  };

  const demanda = await atualizarDemanda(id, {
    responsavelId,
    prioridade: dados.prioridade,
    prazoFinalizacao
  });

  const alteracoes = [
    {
      campo: 'responsável',
      anterior: valoresAnteriores.responsavelId === null ? null : String(valoresAnteriores.responsavelId),
      novo: responsavelId === null ? null : String(responsavelId)
    },
    { campo: 'prioridade', anterior: valoresAnteriores.prioridade, novo: dados.prioridade },
    { campo: 'prazo', anterior: valoresAnteriores.prazoFinalizacao, novo: prazoFinalizacao }
  ];

  for (const alteracao of alteracoes) {
    if (alteracao.anterior !== alteracao.novo) {
      await registrarHistorico({
        demandaId: id,
        usuarioId: usuarioLogado(res).id,
        campo: alteracao.campo,
        valorAnterior: alteracao.anterior,
        valorNovo: alteracao.novo
      });
    }
  }

  res.status(200).json(demanda);
}

rotas.put('/demandas/:id', exigirLogin, exigirPerfil(...PODE_GERENCIAR_DEMANDA), atualizarDemandaRota);
rotas.patch('/demandas/:id', exigirLogin, exigirPerfil(...PODE_GERENCIAR_DEMANDA), atualizarDemandaRota);

export default rotas;