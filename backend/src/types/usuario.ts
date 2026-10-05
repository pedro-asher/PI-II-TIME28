/* ==========================================================================
   Autor: Thiago V Cosmo
   Arquivo: backend/src/types/usuario.ts
   Projeto: DevTrack | PI-II-TIME28
   Objetivo: tipos do usuário do sistema (Reunião 4, rotas de login e usuários).

   Ficam num arquivo próprio porque não são só do login: as rotas de demandas
   (responsável) e de comentários (autor) também referenciam usuários.
   ========================================================================== */

/** Os três perfis de acesso previstos no Documento de Visão. */
export const PERFIS = ['Administrador', 'Líder de Projeto', 'Membro da Equipe'] as const;

/** Um dos valores de PERFIS — o compilador recusa qualquer outro texto. */
export type Perfil = (typeof PERFIS)[number];

/** Usuário como fica guardado no servidor (dados de teste e, depois, banco). */
export interface Usuario {
  id: number;
  nome: string;
  email: string;
  /** Existe só no servidor: nenhuma resposta da API inclui este campo. */
  senha: string;
  perfil: Perfil;
}

/** Usuário como sai nas respostas da API: tudo, menos a senha. */
export type UsuarioPublico = Omit<Usuario, 'senha'>;
