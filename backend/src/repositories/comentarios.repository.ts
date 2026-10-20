/* ==========================================================================
   Autor: João Vitor Iha
   Arquivo: backend/src/repositories/comentarios.repository.ts
   Projeto: DevTrack | PI-II-TIME28
   Objetivo: acesso aos comentários em memória (Reunião 4).
   Quando o banco de dados entrar, só este arquivo muda.
   ========================================================================== */

import { comentarios } from '../data/comentarios.js';
import { usuarios } from '../data/usuarios.js';
import type { Comentario } from '../types/comentario.js';

/** Junta o nome de quem escreveu ao comentário. */
function comAutor(comentario: Comentario) {
  const usuario = usuarios.find((u) => u.id === comentario.usuarioId);
  return { ...comentario, autor: usuario?.nome ?? null };
}

/** Lista os comentários de uma demanda (do mais antigo para o mais novo). */
export async function listarComentarios(demandaId: number) {
  return comentarios
    .filter((c) => c.demandaId === demandaId)
    .map(comAutor);
}

/** Salva um comentário novo. O id e a data/hora são definidos aqui. */
export async function criarComentario(demandaId: number, usuarioId: number, texto: string) {
  const novo: Comentario = {
    id: comentarios.length + 1,
    demandaId: demandaId,
    usuarioId: usuarioId,
    texto: texto,
    dataHora: new Date().toISOString()
  };

  comentarios.push(novo);
  return comAutor(novo);
}
