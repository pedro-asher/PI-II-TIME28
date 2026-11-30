/* ==========================================================================
   Autor: João Vitor Iha
   Arquivo: backend/src/routes/detalhes.routes.ts
   Projeto: DevTrack | PI-II-TIME28
   Objetivo: rotas da minha tela, a de Detalhes da Demanda (Reunião 4, Aluno 5).

   Rotas que fiz:
     GET  /demandas/:id              -> mostra os dados de uma demanda
     GET  /demandas/:id/comentarios  -> lista os comentários dela
     POST /demandas/:id/comentarios  -> cadastra um comentário novo

   Códigos que a API devolve:
     200 = deu certo
     201 = comentário criado
     400 = faltou o texto
     401 = não fez login
     403 = perfil sem permissão (só o Membro da Equipe comenta — regra
           confirmada pela professora na Reunião 1; THIAGO, perfis e permissões)
     404 = a demanda não existe

   POST /demandas/:id/comentarios exige login e perfil Membro da Equipe: o
   autor do comentário é sempre o usuário do token, nunca o que vier no
   corpo da requisição (evita que alguém comente em nome de outro usuário).
   ========================================================================== */

import { Router, type Request, type Response } from 'express';
import { buscarDemandaPorId } from '../repositories/comentarios.repository.js';
import { criarComentario, listarComentarios } from '../repositories/comentarios.repository.js';
import { exigirLogin, exigirPerfil, usuarioLogado } from '../seguranca/autenticacao.js';

const rotas = Router();

// GET /demandas/:id -> mostra todos os dados de uma demanda
rotas.get('/demandas/:id', async (req: Request, res: Response) => {
  // pega o id que veio na URL e transforma em número
  const id = Number(req.params.id);
  const demanda = await buscarDemandaPorId(id);

  // se não achou a demanda, devolve 404
  if (demanda === undefined) {
    res.status(404).json({ erro: 'Demanda não encontrada.' });
    return;
  }

  res.status(200).json(demanda);
});

// GET /demandas/:id/comentarios -> lista os comentários da demanda
rotas.get('/demandas/:id/comentarios', async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const demanda = await buscarDemandaPorId(id);

  // primeiro confere se a demanda existe
  if (demanda === undefined) {
    res.status(404).json({ erro: 'Demanda não encontrada.' });
    return;
  }

  const comentarios = await listarComentarios(id);
  res.status(200).json({ total: comentarios.length, comentarios });
});

// POST /demandas/:id/comentarios -> cadastra um comentário na demanda
// no corpo vem assim: { "texto": "..." }
// a data e a hora quem coloca é o servidor, não quem mandou; o autor é
// sempre o usuário do token (só o Membro da Equipe tem esta permissão)
rotas.post(
  '/demandas/:id/comentarios',
  exigirLogin,
  exigirPerfil('Membro da Equipe'),
  async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const demanda = await buscarDemandaPorId(id);

    // não dá pra comentar numa demanda que não existe
    if (demanda === undefined) {
      res.status(404).json({ erro: 'Demanda não encontrada.' });
      return;
    }

    // se a requisição vier sem corpo, usa um objeto vazio pra não dar erro
    const corpo = req.body ?? {};
    // o trim() tira os espaços do começo e do fim do texto
    const texto = typeof corpo.texto === 'string' ? corpo.texto.trim() : '';

    // o texto não pode ficar vazio
    if (texto === '') {
      res.status(400).json({ erro: 'O texto do comentário não pode ficar vazio.' });
      return;
    }

    // deu tudo certo: salva o comentário e devolve 201
    const comentario = await criarComentario(id, usuarioLogado(res).id, texto);
    res.status(201).json({ mensagem: 'Comentário registrado com sucesso.', comentario });
  }
);

export default rotas;
