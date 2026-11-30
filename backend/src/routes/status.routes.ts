/* ==========================================================================
   Autor: João Vitor Iha
   Arquivo: backend/src/routes/status.routes.ts
   Projeto: DevTrack | PI-II-TIME28
   Objetivo: rotas de status, cancelamento e histórico da demanda (Reunião 5).

   Rotas que fiz:
   GET   /demandas/:id/historico -> lista o histórico da demanda
   PATCH /demandas/:id/status    -> muda o status e registra as horas
   POST  /demandas/:id/cancelar  -> cancela a demanda, informando o motivo

   As duas que alteram precisam de login, porque o histórico guarda quem fez.

   Códigos que a API devolve:
   200 = deu certo
   400 = algum dado veio errado (inclui transição de status fora do fluxo)
   401 = não fez login
   403 = perfil sem permissão para esta ação (THIAGO — perfis e permissões)
   404 = a demanda não existe
   409 = a demanda já foi encerrada (Concluída ou Cancelada)

   Regra de permissão (Documento de Visão, item 2.1.3 e 2.2.4): o Membro da
   Equipe só altera o status de demandas atribuídas a ele mesmo, e só nas
   transições Aberta -> Em andamento e Em andamento -> Em revisão. Cancelar
   e concluir diretamente continuam exclusivos do Administrador e do Líder
   de Projeto. A API recusa (403), não é só a tela que esconde o botão.
   ========================================================================== */

import { Router, type Request, type Response } from 'express';
import { buscarDemandaPorId } from '../repositories/comentarios.repository.js';
import { listarHistorico, registrarHistorico } from '../repositories/historico.repository.js';
import { alterarStatus } from '../repositories/status.repository.js';
import { exigirLogin, exigirPerfil, usuarioLogado } from '../seguranca/autenticacao.js';
import { STATUS, type Status } from '../types/demanda.js';

const rotas = Router();

// demanda concluída ou cancelada não muda mais de status
function estaEncerrada(status: Status) {
  return status === 'Concluída' || status === 'Cancelada';
}

/* Ciclo de vida da demanda (item 2.2.4): transições que o Administrador e o
   Líder de Projeto podem fazer por este PATCH. Cancelar tem rota própria
   (qualquer status não encerrado -> Cancelada), por isso não entra aqui. */
const TRANSICOES_GERENCIAIS: Record<Status, readonly Status[]> = {
  'Aberta': ['Em andamento'],
  'Em andamento': ['Em revisão'],
  'Em revisão': ['Concluída', 'Em andamento'],
  'Concluída': [],
  'Cancelada': []
};

/* O Membro da Equipe só avança as duas primeiras etapas do fluxo (item 2.1.3:
   "alterar o status das demandas atribuídas a ele de Aberta para Em andamento
   e de Em andamento para Em revisão"). Nada de concluir, cancelar ou voltar. */
const TRANSICOES_MEMBRO: Record<Status, readonly Status[]> = {
  'Aberta': ['Em andamento'],
  'Em andamento': ['Em revisão'],
  'Em revisão': [],
  'Concluída': [],
  'Cancelada': []
};

// confere o texto do comentário ou do motivo (mesma regra da tela)
function textoValido(texto: string) {
  return texto.length >= 10 && texto.length <= 500;
}

// confere a data das horas e devolve a mensagem de erro (vazio = está certa)
function erroDaData(data: unknown, dataCriacao: string) {
  if (typeof data !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(data)) {
    return 'Informe a data no formato AAAA-MM-DD.';
  }

  const inicioDoDia = new Date(data + 'T00:00:00');
  const fimDoDia = new Date(data + 'T23:59:59');

  if (isNaN(inicioDoDia.getTime())) {
    return 'Data inválida.';
  }
  // não pode ser antes de a demanda existir
  if (fimDoDia < new Date(dataCriacao)) {
    return 'A data não pode ser antes da abertura da demanda.';
  }
  // nem depois de hoje
  if (inicioDoDia > new Date()) {
    return 'A data não pode ser no futuro.';
  }
  return '';
}

// GET /demandas/:id/historico -> lista o histórico da demanda
rotas.get('/demandas/:id/historico', async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const demanda = await buscarDemandaPorId(id);

  // primeiro confere se a demanda existe
  if (demanda === undefined) {
    res.status(404).json({ erro: 'Demanda não encontrada.' });
    return;
  }

  const registros = await listarHistorico(id);
  res.status(200).json({ total: registros.length, historico: registros });
});

// PATCH /demandas/:id/status -> muda o status e registra as horas
// no corpo vem assim: { "status": "Em revisão", "horas": 1.5, "data": "2026-11-03", "comentario": "..." }
rotas.patch('/demandas/:id/status', exigirLogin, async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const demanda = await buscarDemandaPorId(id);

  if (demanda === undefined) {
    res.status(404).json({ erro: 'Demanda não encontrada.' });
    return;
  }

  // demanda encerrada não pode mais mudar
  if (estaEncerrada(demanda.status)) {
    res.status(409).json({ erro: 'Esta demanda já foi encerrada (' + demanda.status + ').' });
    return;
  }

  // se a requisição vier sem corpo, usa um objeto vazio pra não dar erro
  const corpo = req.body ?? {};

  // o status tem que ser um dos que estão na lista
  const novoStatus = STATUS.find((s) => s === corpo.status);
  if (novoStatus === undefined) {
    res.status(400).json({ erro: 'Status inválido.', campos: ['status'], statusValidos: STATUS });
    return;
  }

  // cancelar precisa de motivo, por isso tem rota própria
  if (novoStatus === 'Cancelada') {
    res.status(400).json({ erro: 'Para cancelar, use POST /demandas/:id/cancelar.', campos: ['status'] });
    return;
  }

  // confere perfil e transição ANTES de validar horas/data/comentário: um
  // Membro sem permissão não deve nem saber se os outros campos estão certos
  const quemAlterou = usuarioLogado(res);

  if (quemAlterou.perfil === 'Membro da Equipe') {
    if (demanda.responsavelId !== quemAlterou.id) {
      res.status(403).json({ erro: 'Você só pode alterar o status de demandas atribuídas a você.' });
      return;
    }
    if (!TRANSICOES_MEMBRO[demanda.status].includes(novoStatus)) {
      res.status(403).json({
        erro: 'Membro da Equipe só pode mover o status de Aberta para Em andamento, ' +
          'ou de Em andamento para Em revisão. As demais mudanças são do Líder de Projeto ou do Administrador.'
      });
      return;
    }
  } else if (!TRANSICOES_GERENCIAIS[demanda.status].includes(novoStatus)) {
    res.status(400).json({
      erro: 'Transição de status inválida: de "' + demanda.status + '" não é possível ir para "' + novoStatus + '".'
    });
    return;
  }

  // as horas têm que ser um número entre 0,5 e 12
  const horas = corpo.horas;
  if (typeof horas !== 'number' || horas < 0.5 || horas > 12) {
    res.status(400).json({ erro: 'As horas devem ser um número entre 0,5 e 12.', campos: ['horas'] });
    return;
  }

  const problemaNaData = erroDaData(corpo.data, demanda.dataCriacao);
  if (problemaNaData !== '') {
    res.status(400).json({ erro: problemaNaData, campos: ['data'] });
    return;
  }

  // o trim() tira os espaços do começo e do fim do texto
  const comentario = typeof corpo.comentario === 'string' ? corpo.comentario.trim() : '';
  if (!textoValido(comentario)) {
    res.status(400).json({ erro: 'O comentário precisa ter entre 10 e 500 caracteres.', campos: ['comentario'] });
    return;
  }

  // deu tudo certo: guarda o status antigo, troca e registra no histórico
  const statusAnterior = demanda.status;
  await alterarStatus(id, novoStatus);

  const registro = await registrarHistorico({
    demandaId: id,
    usuarioId: usuarioLogado(res).id,
    campo: 'status',
    valorAnterior: statusAnterior,
    valorNovo: novoStatus,
    comentario: comentario,
    horas: horas,
    dataApontamento: corpo.data
  });

  res.status(200).json({
    mensagem: 'Atualização registrada com sucesso.',
    demanda: await buscarDemandaPorId(id),
    registro: registro
  });
});

// POST /demandas/:id/cancelar -> cancela a demanda
// no corpo vem assim: { "motivo": "..." }
rotas.post(
  '/demandas/:id/cancelar',
  exigirLogin,
  exigirPerfil('Administrador', 'Líder de Projeto'),
  async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const demanda = await buscarDemandaPorId(id);

    if (demanda === undefined) {
      res.status(404).json({ erro: 'Demanda não encontrada.' });
      return;
    }

    // não dá pra cancelar o que já acabou
    if (estaEncerrada(demanda.status)) {
      res.status(409).json({ erro: 'Esta demanda já foi encerrada (' + demanda.status + ').' });
      return;
    }

    const corpo = req.body ?? {};
    const motivo = typeof corpo.motivo === 'string' ? corpo.motivo.trim() : '';

    // o motivo é obrigatório pra ficar registrado por que cancelaram
    if (!textoValido(motivo)) {
      res.status(400).json({ erro: 'O motivo precisa ter entre 10 e 500 caracteres.', campos: ['motivo'] });
      return;
    }

    const statusAnterior = demanda.status;
    await alterarStatus(id, 'Cancelada');

    const registro = await registrarHistorico({
      demandaId: id,
      usuarioId: usuarioLogado(res).id,
      campo: 'status',
      valorAnterior: statusAnterior,
      valorNovo: 'Cancelada',
      comentario: motivo
    });

    res.status(200).json({
      mensagem: 'Demanda cancelada.',
      demanda: await buscarDemandaPorId(id),
      registro: registro
    });
  }
);

export default rotas;
