/* ========================================================================
   Autor: Breno Rogeri Miquelino
   Arquivo: backend/src/repositories/cadastro.repository.ts
   ======================================================================== */

import { demandas } from '../data/demandas.js';
import { projetos } from '../data/projetos.js';
import { usuarios } from '../data/usuarios.js';
import type { Demanda, Prioridade, Tipo } from '../types/demanda.js';
import type { Projeto } from '../types/projeto.js';

export interface NovaDemanda {
  titulo: string;
  descricao: string;
  tipo: Tipo;
  prioridade: Prioridade;
  projetoId: number;
  responsavelId: number | null;
  prazoFinalizacao: string | null;
}

export async function listarProjetos(): Promise<Projeto[]> {
  return projetos;
}

export async function resolverProjetoId(valor: unknown): Promise<number | undefined> {
  if (typeof valor === 'number' || (typeof valor === 'string' && valor.trim() !== '' && Number.isSafeInteger(Number(valor)))) {
    const id = Number(valor);
    return projetos.find((projeto) => projeto.id === id)?.id;
  }

  if (typeof valor !== 'string' || valor.trim() === '') {
    return undefined;
  }

  const nomeProcurado = valor.trim().toLocaleLowerCase('pt-BR');
  return projetos.find((projeto) => projeto.nome.toLocaleLowerCase('pt-BR') === nomeProcurado)?.id;
}

export async function usuarioExiste(id: number): Promise<boolean> {
  return usuarios.some((usuario) => usuario.id === id);
}

export async function criarDemanda(novaDemanda: NovaDemanda): Promise<Demanda> {
  const agora = new Date().toISOString();
  const demanda: Demanda = {
    id: Math.max(0, ...demandas.map((registro) => registro.id)) + 1,
    titulo: novaDemanda.titulo,
    descricao: novaDemanda.descricao,
    tipo: novaDemanda.tipo,
    prioridade: novaDemanda.prioridade,
    status: 'Aberta',
    projetoId: novaDemanda.projetoId,
    responsavelId: novaDemanda.responsavelId,
    dataCriacao: agora,
    dataAtualizacao: agora,
    prazoFinalizacao: novaDemanda.prazoFinalizacao
  };

  demandas.push(demanda);
  return demanda;
}