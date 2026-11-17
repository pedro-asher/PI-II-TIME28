/* ==========================================================================
   Autor: Thiago V Cosmo
   Arquivo: backend/src/scripts/testar-conexao.ts
   Projeto: DevTrack | PI-II-TIME28
   Objetivo: testar a conexão com o Oracle sem subir o servidor (Reunião 5).

   Como usar (na pasta backend, com o .env preenchido):
     npm run db:testar

   Mostra para onde está conectando, a versão do Oracle, o usuário, quantas
   linhas cada tabela do script tem e se as senhas já estão em hash. Se algo
   falhar, diz o que conferir. Termina com código 0 quando está tudo certo e
   1 quando não está, então serve também para scripts automáticos.
   ========================================================================== */

import { existsSync } from 'node:fs';
import { ARQUIVO_ENV, ambiente } from '../config/env.js';
import {
  TABELAS,
  descreverDestino,
  encerrarBanco,
  explicarErroBanco,
  iniciarBanco,
  verificarBanco
} from '../config/database.js';

function linha(texto: string): void {
  console.log('[db:testar] ' + texto);
}

async function testar(): Promise<boolean> {
  const { usuario, pastaClienteOracle } = ambiente.banco;

  linha('.env: ' + (existsSync(ARQUIVO_ENV) ? ARQUIVO_ENV : 'NÃO ENCONTRADO em ' + ARQUIVO_ENV));
  linha('Destino: ' + descreverDestino());
  linha('Usuário Oracle: ' + (usuario ?? '(DB_USER vazio)'));
  linha('Modo do driver: ' + (pastaClienteOracle === undefined ? 'Thin' : 'Thick (' + pastaClienteOracle + ')'));

  try {
    await iniciarBanco();
    const situacao = await verificarBanco();

    linha('CONECTADO — Oracle ' + situacao.versao + ', usuário ' + situacao.usuario +
      ', hora do banco ' + situacao.horaDoBanco);

    let tudoCerto = true;
    for (const tabela of TABELAS) {
      const total = situacao.tabelas[tabela];
      if (total === null || total === undefined) {
        tudoCerto = false;
        linha('  ' + tabela.padEnd(12) + 'NÃO EXISTE — rode o backend/sql/devtrack.sql');
      } else {
        linha('  ' + tabela.padEnd(12) + total + ' linha(s)');
      }
    }

    if (situacao.senhasSemHash !== null && situacao.senhasSemHash > 0) {
      tudoCerto = false;
      linha('ATENÇÃO: ' + situacao.senhasSemHash + ' usuário(s) com senha fora do formato bcrypt — ' +
        'o login deles falha. Rode o UPDATE da seção "Banco de dados" do backend/README.md.');
    }

    linha(tudoCerto ? 'Tudo certo: a API pode subir com npm start.' : 'Conexão OK, mas há pendências acima.');
    return tudoCerto;
  } catch (erro) {
    linha('FALHOU: ' + explicarErroBanco(erro));
    return false;
  } finally {
    await encerrarBanco();
  }
}

void testar().then((ok) => {
  process.exitCode = ok ? 0 : 1;
});
