/* ==========================================================================
   Autor: Thiago V Cosmo
   Arquivo: backend/src/scripts/gerar-hash.ts
   Projeto: DevTrack | PI-II-TIME28
   Objetivo: gerar o hash bcrypt de uma senha para gravar na coluna
   usuarios.senha (Reunião 5). O banco nunca guarda a senha em si.

   Como usar (na pasta backend):
     npm run senha:hash -- "Senha@2026"
     npm run senha:hash -- "Senha@2026" "Outra@2026"   (várias de uma vez)

   Cada execução gera um hash diferente para a mesma senha (o sal é
   aleatório) e todos funcionam no login: é assim que o bcrypt funciona.
   ========================================================================== */

import { gerarHash } from '../seguranca/senha.js';

async function gerar(): Promise<void> {
  const senhas = process.argv.slice(2);

  if (senhas.length === 0) {
    console.error('Uso: npm run senha:hash -- "Senha@2026"');
    process.exitCode = 1;
    return;
  }

  for (const senha of senhas) {
    console.log(senha + '  ->  ' + (await gerarHash(senha)));
  }
}

void gerar();
