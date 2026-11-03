/* ==========================================================================
   Autor: Thiago V Cosmo
   Arquivo: backend/src/seguranca/autenticacao.ts
   Projeto: DevTrack | PI-II-TIME28
   Objetivo: middlewares que identificam quem está chamando a API a partir do
   token do POST /login (Reunião 5, item 2.2 — Aluno 1).

   Uso nas rotas (exemplo para quem for implementar permissões e histórico):

     import { exigirLogin, exigirPerfil, usuarioLogado } from '../seguranca/autenticacao.js';

     rotas.patch('/demandas/:id', exigirLogin, exigirPerfil('Administrador', 'Líder de Projeto'),
       async (req, res) => {
         const quemAlterou = usuarioLogado(res);   // { id, nome, email, perfil }
         ...
       });

   O frontend manda o token no cabeçalho  Authorization: Bearer <token>
   (js/sessao.js faz isso sozinho na função DevTrack.api).

   Respostas:
     401  sem token, token malformado, adulterado, vencido ou de usuário que
          não existe mais -> o frontend volta para a tela de Login
     403  usuário autenticado, mas o perfil não tem permissão para a ação
   ========================================================================== */

import type { NextFunction, Request, Response } from 'express';
import { buscarUsuarioPorId } from '../repositories/usuarios.repository.js';
import type { Perfil, UsuarioPublico } from '../types/usuario.js';
import { conferirToken } from './token.js';

/** Lê o token do cabeçalho "Authorization: Bearer <token>". */
function lerToken(req: Request): string | undefined {
  const cabecalho = req.get('authorization');
  if (cabecalho === undefined) { return undefined; }

  const [tipo, token] = cabecalho.trim().split(/\s+/);
  if (tipo?.toLowerCase() !== 'bearer' || token === undefined || token === '') {
    return undefined;
  }
  return token;
}

/**
 * Exige um usuário autenticado. Com token válido, guarda o usuário em
 * res.locals.usuario e segue para a rota; sem token válido, responde 401.
 */
export async function exigirLogin(req: Request, res: Response, next: NextFunction): Promise<void> {
  const token = lerToken(req);

  if (token === undefined) {
    res.status(401).json({ erro: 'Faça login para continuar.' });
    return;
  }

  const id = conferirToken(token);
  // Token bom de usuário que foi removido do banco também não vale.
  const usuario = id === undefined ? undefined : await buscarUsuarioPorId(id);

  if (usuario === undefined) {
    res.status(401).json({ erro: 'Sessão inválida ou expirada. Faça login novamente.' });
    return;
  }

  res.locals.usuario = usuario;
  next();
}

/**
 * Restringe a rota a alguns perfis. Usar sempre DEPOIS de exigirLogin.
 * Ex.: exigirPerfil('Administrador') em uma rota só de administrador.
 */
export function exigirPerfil(...perfis: Perfil[]) {
  return (_req: Request, res: Response, next: NextFunction): void => {
    const usuario = res.locals.usuario as UsuarioPublico | undefined;

    if (usuario === undefined) {
      res.status(401).json({ erro: 'Faça login para continuar.' });
      return;
    }
    if (!perfis.includes(usuario.perfil)) {
      res.status(403).json({
        erro: 'Seu perfil (' + usuario.perfil + ') não tem permissão para esta ação.'
      });
      return;
    }
    next();
  };
}

/** Usuário autenticado da requisição atual (disponível depois de exigirLogin). */
export function usuarioLogado(res: Response): UsuarioPublico {
  return res.locals.usuario as UsuarioPublico;
}
