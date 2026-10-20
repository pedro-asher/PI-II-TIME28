/* ==========================================================================
   Autor: João Vitor Iha
   Arquivo: backend/src/routes/detalhes.routes.ts
   Projeto: DevTrack | PI-II-TIME28
   Objetivo: rotas da tela de Detalhes da Demanda (Reunião 4, item 2.2 —
   parte individual do Aluno 5).

     GET  /demandas/:id              -> mostra todos os dados de uma demanda
     GET  /demandas/:id/comentarios  -> lista os comentários da demanda
     POST /demandas/:id/comentarios  -> registra um comentário na demanda

   Respostas:
     200  deu certo
     201  comentário registrado
     400  texto vazio ou usuário inválido
     404  demanda não encontrada
   ========================================================================== */

import { Router, type Request, type Response } from 'express';
import { buscarDemandaPorId } from '../repositories/demandas.repository.js';
import { buscarUsuarioPorId } from '../repositories/usuarios.repository.js';
import { criarComentario, listarComentarios } from '../repositories/comentarios.repository.js';

const rotas = Router();

/**
 * GET /demandas/:id
 * Mostra todos os dados de uma demanda.
 */
rotas.get('/demandas/:id', async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const demanda = await buscarDemandaPorId(id);

  if (demanda === undefined) {
    res.status(404).json({ erro: 'Demanda não encontrada.' });
    return;
  }

  res.status(200).json(demanda);
});

/**
 * GET /demandas/:id/comentarios
 * Lista os comentários da demanda.
 */
rotas.get('/demandas/:id/comentarios', async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const demanda = await buscarDemandaPorId(id);

  if (demanda === undefined) {
    res.status(404).json({ erro: 'Demanda não encontrada.' });
    return;
  }

  const comentarios = await listarComentarios(id);
  res.status(200).json({ total: comentarios.length, comentarios });
});

/**
 * POST /demandas/:id/comentarios
 * Corpo esperado (JSON): { "usuarioId": 5, "texto": "..." }
 * A data e o horário são colocados pelo servidor.
 */
rotas.post('/demandas/:id/comentarios', async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const demanda = await buscarDemandaPorId(id);

  if (demanda === undefined) {
    res.status(404).json({ erro: 'Demanda não encontrada.' });
    return;
  }

  // Se a requisição vier sem corpo, usa um objeto vazio
  const corpo = req.body ?? {};
  const texto = typeof corpo.texto === 'string' ? corpo.texto.trim() : '';

  // O texto não pode ficar vazio
  if (texto === '') {
    res.status(400).json({ erro: 'O texto do comentário não pode ficar vazio.' });
    return;
  }

  // O comentário precisa ser de um usuário que existe
  const usuario = await buscarUsuarioPorId(Number(corpo.usuarioId));

  if (usuario === undefined) {
    res.status(400).json({ erro: 'Informe um usuário válido no campo usuarioId.' });
    return;
  }

  const comentario = await criarComentario(id, usuario.id, texto);
  res.status(201).json({ mensagem: 'Comentário registrado com sucesso.', comentario });
});

export default rotas;
