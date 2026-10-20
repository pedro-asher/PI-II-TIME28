/* ==========================================================================
   Autor: Pedro Asher Cavalheri e Silva
   Arquivo: backend/src/data/demandas.ts
   Projeto: DevTrack | PI-II-TIME28
   Objetivo: demandas de teste em memória, compartilhadas pela equipe
   (Reunião 4, item 2.1).

   Os dados foram montados para demonstrar as rotas de todos os integrantes:
   - todos os tipos, prioridades e status aparecem ao menos uma vez;
   - há demandas críticas em aberto e com prazo próximo, para o dashboard;
   - duas demandas estão sem responsável (o campo pode ficar vazio);
   - uma demanda está sem prazo (o prazo é opcional);
   - a demanda 3 tem a palavra "imagens" só na descrição, para demonstrar
     que a busca procura no título E na descrição.

   Responsáveis apontam para os ids de data/usuarios.ts e projetos para os
   ids de data/projetos.ts. O prazo usa só a data (AAAA-MM-DD), que é o
   formato que o campo de data das telas produz.
   ========================================================================== */

import type { Demanda } from '../types/demanda.js';

export const demandas: Demanda[] = [
  {
    id: 1,
    titulo: 'Corrigir falha no login',
    descricao: 'Usuários com e-mail em letras maiúsculas não conseguem acessar o sistema.',
    tipo: 'Defeito',
    prioridade: 'Crítica',
    status: 'Aberta',
    projetoId: 1,
    responsavelId: 4,
    dataCriacao: '2026-09-01T10:00:00.000Z',
    dataAtualizacao: '2026-09-01T10:00:00.000Z',
    prazoFinalizacao: '2026-10-22'
  },
  {
    id: 2,
    titulo: 'Criar tela de cadastro de clientes',
    descricao: 'Desenvolver a tela de cadastro com validação dos campos obrigatórios.',
    tipo: 'Tarefa',
    prioridade: 'Alta',
    status: 'Em andamento',
    projetoId: 2,
    responsavelId: 5,
    dataCriacao: '2026-09-05T14:30:00.000Z',
    dataAtualizacao: '2026-10-10T09:00:00.000Z',
    prazoFinalizacao: '2026-10-30'
  },
  {
    id: 3,
    titulo: 'Otimizar carregamento da página inicial',
    descricao: 'Reduzir o tempo de carregamento comprimindo as imagens do painel.',
    tipo: 'Melhoria',
    prioridade: 'Média',
    status: 'Em revisão',
    projetoId: 3,
    responsavelId: 2,
    dataCriacao: '2026-09-10T09:15:00.000Z',
    dataAtualizacao: '2026-10-14T16:20:00.000Z',
    prazoFinalizacao: '2026-11-15'
  },
  {
    id: 4,
    titulo: 'Documentar API de usuários',
    descricao: 'Descrever as rotas de login e de listagem de usuários no README.',
    tipo: 'Documentação',
    prioridade: 'Baixa',
    status: 'Aberta',
    projetoId: 2,
    responsavelId: null,
    dataCriacao: '2026-09-12T11:00:00.000Z',
    dataAtualizacao: '2026-09-12T11:00:00.000Z',
    prazoFinalizacao: null
  },
  {
    id: 5,
    titulo: 'Ajustar validação de formulário',
    descricao: 'Exibir mensagens de erro específicas para cada campo inválido.',
    tipo: 'Melhoria',
    prioridade: 'Alta',
    status: 'Concluída',
    projetoId: 3,
    responsavelId: 3,
    dataCriacao: '2026-08-20T08:45:00.000Z',
    dataAtualizacao: '2026-10-04T17:00:00.000Z',
    prazoFinalizacao: '2026-10-05'
  },
  {
    id: 6,
    titulo: 'Criar filtro por projeto',
    descricao: 'Permitir filtrar a listagem de demandas pelo projeto associado.',
    tipo: 'Tarefa',
    prioridade: 'Baixa',
    status: 'Cancelada',
    projetoId: 1,
    responsavelId: 4,
    dataCriacao: '2026-08-18T13:00:00.000Z',
    dataAtualizacao: '2026-09-02T10:30:00.000Z',
    prazoFinalizacao: '2026-10-10'
  },
  {
    id: 7,
    titulo: 'Corrigir erro ao salvar relatório',
    descricao: 'O sistema retorna erro ao salvar relatórios com mais de 100 linhas.',
    tipo: 'Defeito',
    prioridade: 'Crítica',
    status: 'Em andamento',
    projetoId: 1,
    responsavelId: 5,
    dataCriacao: '2026-10-01T15:20:00.000Z',
    dataAtualizacao: '2026-10-16T11:45:00.000Z',
    prazoFinalizacao: '2026-10-23'
  },
  {
    id: 8,
    titulo: 'Revisar textos da tela de login',
    descricao: 'Padronizar as mensagens de erro e os rótulos da tela de login.',
    tipo: 'Documentação',
    prioridade: 'Média',
    status: 'Em revisão',
    projetoId: 2,
    responsavelId: 3,
    dataCriacao: '2026-10-02T10:10:00.000Z',
    dataAtualizacao: '2026-10-17T15:00:00.000Z',
    prazoFinalizacao: '2026-11-10'
  },
  {
    id: 9,
    titulo: 'Implementar exportação de relatório',
    descricao: 'Permitir exportar o relatório mensal de demandas em formato CSV.',
    tipo: 'Tarefa',
    prioridade: 'Alta',
    status: 'Aberta',
    projetoId: 3,
    responsavelId: 2,
    dataCriacao: '2026-10-08T09:00:00.000Z',
    dataAtualizacao: '2026-10-08T09:00:00.000Z',
    prazoFinalizacao: '2026-10-25'
  },
  {
    id: 10,
    titulo: 'Melhorar contraste das etiquetas',
    descricao: 'Aumentar o contraste das etiquetas de status para facilitar a leitura.',
    tipo: 'Melhoria',
    prioridade: 'Baixa',
    status: 'Aberta',
    projetoId: 1,
    responsavelId: null,
    dataCriacao: '2026-10-15T16:40:00.000Z',
    dataAtualizacao: '2026-10-15T16:40:00.000Z',
    prazoFinalizacao: '2026-11-20'
  }
];