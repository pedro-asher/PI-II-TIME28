/* ==========================================================================
   Autor: Thiago V Cosmo
   Arquivo: backend/src/routes/usuarios.routes.ts
   Projeto: DevTrack | PI-II-TIME28
   Objetivo: GET /usuarios, a lista de usuários pré-cadastrados, sem expor as
   senhas (Reunião 4, item 2.2 — parte individual do Aluno 1).

   Filtro opcional por perfil, na URL:
     /usuarios?perfil=Administrador
     /usuarios?perfil=Líder de Projeto
     /usuarios?perfil=Membro da Equipe
   Maiúsculas e acentos não importam: ?perfil=lider de projeto também vale.

   Respostas:
     200  { total, usuarios: [...] }   (com filtro: { total, perfil, usuarios })
     400  perfil que não existe, ou o parâmetro perfil repetido na URL
     405  qualquer outro método em /usuarios (cadastro de usuário não é desta etapa)
   ========================================================================== */

import { Router, type Request, type Response } from 'express';
import { listarUsuarios } from '../repositories/usuarios.repository.js';
import { PERFIS, type Perfil } from '../types/usuario.js';

const rotas = Router();

/** Tira acentos, espaços extras e maiúsculas: "Líder  de Projeto" -> "lider de projeto". */
function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/** Encontra o perfil oficial correspondente ao texto da URL, se houver. */
function encontrarPerfil(texto: string): Perfil | undefined {
  const procurado = normalizar(texto);
  return PERFIS.find((perfil) => normalizar(perfil) === procurado);
}

/**
 * GET /usuarios
 * GET /usuarios?perfil=<perfil>
 */
rotas.get('/usuarios', async (req: Request, res: Response) => {
  const { perfil } = req.query;

  // Sem filtro (ou ?perfil= vazio): todos os usuários.
  if (perfil === undefined || perfil === '') {
    const usuarios = await listarUsuarios();
    res.status(200).json({ total: usuarios.length, usuarios });
    return;
  }

  // ?perfil=a&perfil=b chega como lista: um perfil por vez.
  if (typeof perfil !== 'string') {
    res.status(400).json({
      erro: 'Informe um único perfil no parâmetro perfil.',
      perfisValidos: PERFIS
    });
    return;
  }

  const perfilEncontrado = encontrarPerfil(perfil);

  if (perfilEncontrado === undefined) {
    res.status(400).json({
      erro: 'Perfil inválido: "' + perfil + '".',
      perfisValidos: PERFIS
    });
    return;
  }

  const usuarios = await listarUsuarios(perfilEncontrado);
  res.status(200).json({ total: usuarios.length, perfil: perfilEncontrado, usuarios });
});

/** Outros métodos em /usuarios: 405 com o cabeçalho Allow. */
rotas.all('/usuarios', (_req: Request, res: Response) => {
  res.set('Allow', 'GET, HEAD');
  res.status(405).json({ erro: 'Método não permitido. Use GET /usuarios.' });
});

export default rotas;
