/* ==========================================================================
   Autor: João Vitor Iha
   Arquivo: backend/src/repositories/comentarios.repository.ts
   Projeto: DevTrack | PI-II-TIME28
   Objetivo: funções que buscam e salvam os comentários (Reunião 4).
   As rotas usam essas funções em vez de mexer direto na lista, assim
   quando o banco de dados entrar só precisa mudar aqui.
   ========================================================================== */

import { comentarios } from '../data/comentarios.js';
import { usuarios } from '../data/usuarios.js';
import type { Comentario } from '../types/comentario.js';

// coloca o nome de quem escreveu junto com o comentário
function comAutor(comentario: Comentario) {
  const usuario = usuarios.find((u) => u.id === comentario.usuarioId);
  return { ...comentario, autor: usuario?.nome ?? null };
}

// lista os comentários de uma demanda, na ordem em que foram feitos
export async function listarComentarios(demandaId: number) {
  return comentarios
    .filter((c) => c.demandaId === demandaId)
    .map(comAutor);
}

// salva um comentário novo na lista
// o id e a data/hora são gerados aqui, quem manda não escolhe
export async function criarComentario(demandaId: number, usuarioId: number, texto: string) {
  const novo: Comentario = {
    id: comentarios.length + 1,         // próximo número da lista
    demandaId: demandaId,
    usuarioId: usuarioId,
    texto: texto,
    dataHora: new Date().toISOString()  // data e hora de agora
  };

  comentarios.push(novo);
  return comAutor(novo);
}
