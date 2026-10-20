/* ==========================================================================
   Autor: Pedro Asher Cavalheri e Silva
   Arquivo: backend/src/data/projetos.ts
   Projeto: DevTrack | PI-II-TIME28
   Objetivo: projetos de teste em memória, compartilhados pela equipe
   (Reunião 4, item 2.1).

   São os mesmos projetos que aparecem nos filtros da tela de Listagem,
   para os dados do backend e do front ficarem coerentes.
   ========================================================================== */

import type { Projeto } from '../types/projeto.js';

export const projetos: Projeto[] = [
  { id: 1, nome: 'Portal do Colaborador' },
  { id: 2, nome: 'Controle de Clientes' },
  { id: 3, nome: 'CRM Vendas' }
];