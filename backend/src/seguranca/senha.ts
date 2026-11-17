/* ==========================================================================
   Autor: Thiago V Cosmo
   Arquivo: backend/src/seguranca/senha.ts
   Projeto: DevTrack | PI-II-TIME28
   Objetivo: senhas guardadas como hash no banco (Reunião 5 — login do
   Aluno 1 lendo a tabela usuarios do Oracle).

   A coluna usuarios.senha guarda o hash bcrypt da senha, nunca a senha:
   quem lê o banco (ou um backup dele) não descobre a senha de ninguém.
   O hash tem 60 caracteres e embute tudo o que a conferência precisa:

     $2b$10$Wm0... -> versão do algoritmo ($2b$), custo (10) e, em seguida,
                      o "sal" aleatório e o resultado do cálculo.

   Por causa do sal, a mesma senha gera um hash diferente a cada vez — por
   isso a conferência não compara textos: o bcrypt refaz o cálculo com o sal
   do hash guardado. O custo 10 faz cada tentativa levar ~0,1 s, o que torna
   inviável testar milhões de senhas e não atrapalha um login.

   Biblioteca: bcryptjs (JavaScript puro, sem compilação nativa, então o
   npm install funciona igual no Windows, no Linux e no macOS).
   Para gerar o hash de uma senha nova: npm run senha:hash -- "Senha@2026"
   ========================================================================== */

import bcrypt from 'bcryptjs';

/** Custo do bcrypt: cada +1 dobra o tempo de cálculo. 10 é o padrão usual. */
export const CUSTO_BCRYPT = 10;

/**
 * Hash de uma senha que ninguém tem, gerado uma vez com o mesmo custo. O
 * login confere contra ele quando o e-mail não está cadastrado: a resposta
 * leva o mesmo tempo nos dois casos e não revela quais e-mails existem.
 */
export const HASH_SEM_USUARIO = '$2b$10$gIZEEqfKge3x7FAIVu9QrO6uKwPT3w/BU7cZH9L1mlCzWdgBq4j9i';

/** Gera o hash bcrypt de uma senha (o que vai para a coluna usuarios.senha). */
export function gerarHash(senha: string): Promise<string> {
  return bcrypt.hash(senha, CUSTO_BCRYPT);
}

/**
 * Confere a senha digitada com o hash guardado. A comparação interna já é
 * feita em tempo constante. Hash inválido (ex.: senha ainda em texto puro
 * no banco) nunca confere.
 */
export function senhaConfere(digitada: string, hash: string): Promise<boolean> {
  return bcrypt.compare(digitada, hash);
}

/** Diz se o texto tem o formato de um hash bcrypt ($2a$, $2b$ ou $2y$ + 56 caracteres). */
export function pareceHashBcrypt(texto: string): boolean {
  return /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(texto);
}
