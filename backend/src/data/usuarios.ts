/* ==========================================================================
   Autor: Thiago V Cosmo
   Arquivo: backend/src/data/usuarios.ts
   Projeto: DevTrack | PI-II-TIME28
   Objetivo: usuários de teste em memória, compartilhados pela equipe
   (Reunião 4, item 2.1), com os três perfis do sistema.

   Decisões sobre estes dados:
   - Os nomes são os mesmos responsáveis que já aparecem nas telas de
     Listagem e de Dashboard. Assim os dados de teste de demandas e
     comentários podem apontar para estes ids e as telas continuam coerentes.
   - Os e-mails usam o domínio institucional e as senhas seguem a regra da
     tela de Login (mínimo de 8 caracteres, maiúscula, minúscula, número e
     símbolo). Quando a tela for ligada à API, estes usuários já passam pelas
     validações dela.
   - A senha está em texto puro só porque são dados de teste em memória.
     Nenhuma rota devolve este campo (ver semSenha em
     repositories/usuarios.repository.ts). Com o banco de dados, ele passa a
     guardar um hash e só a conferência do login muda.

   Reunião 5: login, sessão e GET /usuarios passaram a ler a tabela usuarios
   do Oracle, com a senha em hash bcrypt. Este array continua só porque os
   repositórios que ainda leem dados em memória usam os nomes daqui. Pode
   ser apagado quando todos estiverem no banco.
   ========================================================================== */

import type { Usuario } from '../types/usuario.js';

export const usuarios: Usuario[] = [
  {
    id: 1,
    nome: 'Patrícia Nogueira',
    email: 'patricia.nogueira@puccampinas.edu.br',
    senha: 'Patricia@2026',
    perfil: 'Administrador'
  },
  {
    id: 2,
    nome: 'Rafael Martins',
    email: 'rafael.martins@puccampinas.edu.br',
    senha: 'Rafael@2026',
    perfil: 'Líder de Projeto'
  },
  {
    id: 3,
    nome: 'Mariana Alves',
    email: 'mariana.alves@puccampinas.edu.br',
    senha: 'Mariana@2026',
    perfil: 'Líder de Projeto'
  },
  {
    id: 4,
    nome: 'Lucas Ferreira',
    email: 'lucas.ferreira@puccampinas.edu.br',
    senha: 'Lucas@2026',
    perfil: 'Membro da Equipe'
  },
  {
    id: 5,
    nome: 'Camila Rodrigues',
    email: 'camila.rodrigues@puccampinas.edu.br',
    senha: 'Camila@2026',
    perfil: 'Membro da Equipe'
  }
];
