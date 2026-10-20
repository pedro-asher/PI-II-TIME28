/* ==========================================================================
   Autor: Thiago V Cosmo
   Arquivo: backend/src/repositories/usuarios.repository.ts
   Projeto: DevTrack | PI-II-TIME28
   Objetivo: único ponto de acesso aos dados de usuários (Reunião 4).

   As rotas nunca mexem no array de data/usuarios.ts diretamente: pedem os
   dados a estas funções. É o que o documento da Reunião 4 pede para a etapa
   do banco: "a estrutura das rotas deverá ser mantida, substituindo-se apenas
   a forma de acesso aos dados". Quando o banco entrar, muda o corpo destas
   funções (consulta SQL no lugar do array) e as rotas ficam como estão.

   Por isso as funções já são assíncronas, mesmo lendo um array: consulta a
   banco é assíncrona, e as rotas já são escritas com await.
   ========================================================================== */

import { usuarios } from '../data/usuarios.js';
import type { Perfil, Usuario, UsuarioPublico } from '../types/usuario.js';

/**
 * Converte o registro interno no formato que pode sair do servidor.
 * Monta o objeto campo a campo (em vez de apenas apagar a senha) de
 * propósito: se um campo sensível for criado no futuro, ele não vaza por
 * padrão — só sai o que estiver listado aqui.
 */
export function semSenha(usuario: Usuario): UsuarioPublico {
  return {
    id: usuario.id,
    nome: usuario.nome,
    email: usuario.email,
    perfil: usuario.perfil
  };
}

/**
 * Lista os usuários sem a senha, em ordem alfabética de nome.
 * Com perfil informado, devolve só os usuários daquele perfil.
 */
export async function listarUsuarios(perfil?: Perfil): Promise<UsuarioPublico[]> {
  return usuarios
    .filter((usuario) => perfil === undefined || usuario.perfil === perfil)
    .map(semSenha)
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
}

/**
 * Busca pelo e-mail sem diferenciar maiúsculas de minúsculas.
 * Devolve o registro COMPLETO, com a senha: uso exclusivo da conferência de
 * credenciais do POST /login, que nunca repassa esse objeto na resposta.
 */
export async function buscarUsuarioPorEmail(email: string): Promise<Usuario | undefined> {
  const procurado = email.trim().toLowerCase();
  return usuarios.find((usuario) => usuario.email.toLowerCase() === procurado);
}

/**
 * Busca pelo id, já sem a senha. Fica disponível para as rotas de demandas
 * (conferir se o responsável existe) e de comentários (autor do comentário).
 */
export async function buscarUsuarioPorId(id: number): Promise<UsuarioPublico | undefined> {
  const usuario = usuarios.find((registro) => registro.id === id);
  return usuario === undefined ? undefined : semSenha(usuario);
}
