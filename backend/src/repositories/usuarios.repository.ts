/* ==========================================================================
   Autor: Thiago V Cosmo
   Arquivo: backend/src/repositories/usuarios.repository.ts
   Projeto: DevTrack | PI-II-TIME28
   Objetivo: único ponto de acesso aos dados de usuários (Reunião 4).

   As rotas nunca mexem nos dados diretamente: pedem os dados a estas
   funções. É o que o documento da Reunião 4 pede para a etapa do banco: "a
   estrutura das rotas deverá ser mantida, substituindo-se apenas a forma de
   acesso aos dados".

   Reunião 5: os dados passam a vir da tabela usuarios do Oracle (script
   backend/sql/devtrack.sql). Mudou só o corpo das funções — consulta SQL no
   lugar do array de data/usuarios.ts —, e as rotas de login, sessão e
   usuários continuam iguais. A coluna senha guarda o hash bcrypt
   (seguranca/senha.ts), e só a busca por e-mail, usada no POST /login, lê
   essa coluna.
   ========================================================================== */

import { consultar } from '../config/database.js';
import type { Perfil, Usuario, UsuarioPublico } from '../types/usuario.js';

/*
 * Os apelidos entre aspas fazem as colunas voltarem com o nome dos campos do
 * tipo Usuario (sem aspas, o Oracle devolveria ID, NOME...). O perfil sempre
 * é um dos três de PERFIS: o CHECK ck_usuarios_perfil do script não deixa
 * gravar outro valor.
 */
const SELECT_PUBLICO = `
  SELECT id     AS "id",
         nome   AS "nome",
         email  AS "email",
         perfil AS "perfil"
    FROM usuarios`;

/** O mesmo SELECT com o hash da senha: só para a conferência do login. */
const SELECT_COM_SENHA = `
  SELECT id     AS "id",
         nome   AS "nome",
         email  AS "email",
         perfil AS "perfil",
         senha  AS "senha"
    FROM usuarios`;

/**
 * Converte o registro no formato que pode sair do servidor.
 * Monta o objeto campo a campo (em vez de apenas apagar a senha) de
 * propósito: se um campo sensível for criado no futuro, ele não vaza por
 * padrão — só sai o que estiver listado aqui.
 */
export function semSenha(usuario: UsuarioPublico): UsuarioPublico {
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
 * A ordenação fica no JavaScript (localeCompare com 'pt-BR') para "Á" vir
 * junto do "A"; o ORDER BY padrão do Oracle compara os bytes do texto.
 */
export async function listarUsuarios(perfil?: Perfil): Promise<UsuarioPublico[]> {
  const resultado = perfil === undefined
    ? await consultar<UsuarioPublico>(SELECT_PUBLICO)
    : await consultar<UsuarioPublico>(SELECT_PUBLICO + ' WHERE perfil = :perfil', { perfil });

  return (resultado.rows ?? [])
    .map(semSenha)
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
}

/**
 * Busca pelo e-mail sem diferenciar maiúsculas de minúsculas.
 * Devolve o registro COMPLETO, com o hash da senha: uso exclusivo da
 * conferência de credenciais do POST /login, que nunca repassa esse objeto
 * na resposta. O e-mail vai como parâmetro (:email), nunca colado no SQL:
 * assim um e-mail malicioso não vira comando (SQL injection).
 */
export async function buscarUsuarioPorEmail(email: string): Promise<Usuario | undefined> {
  const procurado = email.trim().toLowerCase();
  const resultado = await consultar<Usuario>(
    SELECT_COM_SENHA + ' WHERE LOWER(email) = :email',
    { email: procurado }
  );
  return resultado.rows?.[0];
}

/**
 * Busca pelo id, já sem a senha. Usada a cada requisição autenticada
 * (seguranca/autenticacao.ts) e pelas rotas de demandas e comentários.
 */
export async function buscarUsuarioPorId(id: number): Promise<UsuarioPublico | undefined> {
  // Number('abc') chega aqui como NaN (ex.: usuarioId ausente no corpo):
  // não existe usuário com esse id, e o Oracle recusaria o NaN no bind.
  if (!Number.isSafeInteger(id) || id <= 0) {
    return undefined;
  }

  const resultado = await consultar<UsuarioPublico>(SELECT_PUBLICO + ' WHERE id = :id', { id });
  const linha = resultado.rows?.[0];
  return linha === undefined ? undefined : semSenha(linha);
}
