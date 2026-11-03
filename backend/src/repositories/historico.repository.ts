/* ==========================================================================
   Autor: João Vitor Iha
   Arquivo: backend/src/repositories/historico.repository.ts
   Projeto: DevTrack | PI-II-TIME28
   Objetivo: funções que buscam e salvam o histórico da demanda (Reunião 5).
   Quem altera uma demanda chama registrarHistorico. Quando o banco entrar,
   só precisa mudar aqui.
   ========================================================================== */

import { historico } from '../data/historico.js';
import { usuarios } from '../data/usuarios.js';
import type { Historico, NovoHistorico } from '../types/historico.js';

// coloca o nome de quem fez a alteração junto com o registro
function comAutor(registro: Historico) {
  const usuario = usuarios.find((u) => u.id === registro.usuarioId);
  return { ...registro, autor: usuario?.nome ?? null };
}

// lista o histórico de uma demanda, na ordem em que aconteceu
export async function listarHistorico(demandaId: number) {
  return historico
    .filter((h) => h.demandaId === demandaId)
    .map(comAutor);
}

// salva um registro novo no histórico
// o id e a data/hora são gerados aqui
export async function registrarHistorico(dados: NovoHistorico) {
  const novo: Historico = {
    id: historico.length + 1, // próximo número da lista
    demandaId: dados.demandaId,
    usuarioId: dados.usuarioId,
    campo: dados.campo,
    valorAnterior: dados.valorAnterior,
    valorNovo: dados.valorNovo,
    comentario: dados.comentario ?? null,
    horas: dados.horas ?? null,
    dataApontamento: dados.dataApontamento ?? null,
    dataHora: new Date().toISOString() // data e hora de agora
  };

  historico.push(novo);
  return comAutor(novo);
}
