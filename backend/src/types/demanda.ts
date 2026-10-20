/* ==========================================================================
   Autor: Pedro Asher Cavalheri e Silva
   Arquivo: backend/src/types/demanda.ts
   Projeto: DevTrack | PI-II-TIME28
   Objetivo: formato de uma demanda e os valores aceitos em tipo, prioridade
   e status (Reunião 4, item 2.1), conforme o Documento de Visão.
   ========================================================================== */

/* As listas abaixo são a fonte única dos valores válidos. O "as const" faz o
   TypeScript tratá-las como valores fixos, e não como texto qualquer — é isso
   que permite derivar os tipos logo em seguida. */
export const TIPOS = ['Tarefa', 'Defeito', 'Melhoria', 'Documentação'] as const;
export const PRIORIDADES = ['Crítica', 'Alta', 'Média', 'Baixa'] as const;
export const STATUS = ['Aberta', 'Em andamento', 'Em revisão', 'Concluída', 'Cancelada'] as const;

/* Cada tipo abaixo aceita apenas um dos valores da lista correspondente.
   Se alguém escrever 'Bug' em vez de 'Defeito', o TypeScript acusa o erro
   antes do programa rodar. */
export type Tipo = (typeof TIPOS)[number];
export type Prioridade = (typeof PRIORIDADES)[number];
export type Status = (typeof STATUS)[number];

/* Uma demanda como ela é guardada. Projeto e responsável são guardados por
   id, não por nome — é assim que vai funcionar no banco de dados depois. */
export interface Demanda {
  id: number;
  titulo: string;
  descricao: string;
  tipo: Tipo;
  prioridade: Prioridade;
  status: Status;
  projetoId: number;
  responsavelId: number | null;   // null = demanda sem responsável atribuído
  dataCriacao: string;            // formato ISO: '2026-09-01T10:00:00.000Z'
  dataAtualizacao: string;
  prazoFinalizacao: string | null; // opcional, conforme o Documento de Visão
}

/* O formato devolvido pela listagem: em vez dos ids, os nomes do projeto e
   do responsável, que é o que a tela mostra. */
export interface DemandaListada {
  id: number;
  titulo: string;
  tipo: Tipo;
  prioridade: Prioridade;
  status: Status;
  projeto: string;
  responsavel: string | null;
  dataCriacao: string;
  prazoFinalizacao: string | null;
}