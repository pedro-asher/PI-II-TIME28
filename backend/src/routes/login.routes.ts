/* ==========================================================================
   Autor: Thiago V Cosmo
   Arquivo: backend/src/routes/login.routes.ts
   Projeto: DevTrack | PI-II-TIME28
   Objetivo: POST /login, a rota da tela de Login (Reunião 4, item 2.2 —
   parte individual do Aluno 1), e GET /sessao (Reunião 5).

   Reunião 4: confere e-mail e senha e devolve os dados do usuário com o
   perfil, sem a senha.
   Reunião 5: a resposta de sucesso passa a trazer também um token de sessão
   (seguranca/token.ts). A tela guarda o token e o envia nas próximas
   requisições, o que mantém o usuário autenticado ao navegar entre as telas.
   GET /sessao confere esse token e devolve quem está logado.
   Reunião 5 (banco): o usuário vem da tabela usuarios do Oracle e a senha
   é conferida contra o hash bcrypt guardado nela (seguranca/senha.ts).

   As validações da tela (js/login.js) não substituem as daqui: a API recusa
   dados inválidos mesmo quando a requisição não vem da tela.

   Respostas do POST /login:
     200  credenciais corretas -> { mensagem, token, expiraEm, usuario: { id, nome, email, perfil } }
     400  corpo ausente, campo obrigatório vazio, tipo errado ou e-mail malformado
     401  e-mail não cadastrado ou senha errada (a mesma mensagem para os dois)
     405  qualquer outro método em /login
     503  banco de dados fora do ar (resposta montada no app.ts)

   Respostas do GET /sessao (cabeçalho Authorization: Bearer <token>):
     200  { usuario: { id, nome, email, perfil } }
     401  sem token, token adulterado ou vencido
   ========================================================================== */

import { Router, type Request, type Response } from 'express';
import { buscarUsuarioPorEmail, semSenha } from '../repositories/usuarios.repository.js';
import { exigirLogin, usuarioLogado } from '../seguranca/autenticacao.js';
import { HASH_SEM_USUARIO, pareceHashBcrypt, senhaConfere } from '../seguranca/senha.js';
import { emitirToken } from '../seguranca/token.js';

const rotas = Router();

/** Mesmo formato geral de e-mail que js/login.js usa na tela. */
const FORMATO_EMAIL = /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/;

/** Corpo JSON lido pelo express.json(): um objeto comum, não lista nem texto. */
function ehObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor);
}

/** Campo ausente: não enviado, null ou texto só com espaços. */
function estaVazio(valor: unknown): boolean {
  return valor === undefined || valor === null || (typeof valor === 'string' && valor.trim() === '');
}

/**
 * POST /login
 * Corpo esperado (JSON): { "email": "...", "senha": "..." }
 */
rotas.post('/login', async (req: Request, res: Response) => {
  const corpo: unknown = req.body;

  // 1) Sem Content-Type: application/json o express.json() não lê o corpo e
  //    req.body fica undefined. Lista ou texto no lugar do objeto também cai aqui.
  if (!ehObjeto(corpo)) {
    res.status(400).json({
      erro: 'Envie no corpo da requisição um JSON com os campos email e senha.'
    });
    return;
  }

  const { email, senha } = corpo;

  // 2) Campos obrigatórios. A lista "campos" diz exatamente o que faltou,
  //    para a tela marcar o campo certo quando for ligada à API.
  const ausentes: string[] = [];
  if (estaVazio(email)) { ausentes.push('email'); }
  if (estaVazio(senha)) { ausentes.push('senha'); }

  if (ausentes.length > 0) {
    const inicio = ausentes.length === 1 ? 'Campo obrigatório ausente: ' : 'Campos obrigatórios ausentes: ';
    res.status(400).json({
      erro: inicio + ausentes.join(' e ') + '.',
      campos: ausentes
    });
    return;
  }

  // 3) Tipos: { "email": 123 } ou { "senha": true } são dados inválidos.
  if (typeof email !== 'string' || typeof senha !== 'string') {
    res.status(400).json({ erro: 'Os campos email e senha devem ser texto.' });
    return;
  }

  // 4) Formato do e-mail. Espaços nas pontas e maiúsculas não contam:
  //    " Lucas.Ferreira@PUCCampinas.edu.br " encontra o mesmo usuário.
  //    A senha não é alterada: espaço também é caractere de senha.
  const emailNormalizado = email.trim().toLowerCase();

  if (!FORMATO_EMAIL.test(emailNormalizado)) {
    res.status(400).json({
      erro: 'E-mail em formato inválido.',
      campos: ['email']
    });
    return;
  }

  // 5) Conferência das credenciais no banco. Mesmo sem usuário com esse
  //    e-mail, a comparação roda (contra um hash que ninguém tem), para o
  //    tempo de resposta não indicar quais e-mails estão cadastrados. A
  //    mensagem também é uma só nos dois casos.
  const usuario = await buscarUsuarioPorEmail(emailNormalizado);
  const senhaCorreta = await senhaConfere(senha, usuario?.senha ?? HASH_SEM_USUARIO);

  // Senha ainda em texto puro no banco nunca confere com o bcrypt. O aviso
  // no terminal diz qual usuário precisa do UPDATE do backend/README.md.
  if (usuario !== undefined && !pareceHashBcrypt(usuario.senha)) {
    console.warn('[DevTrack] A senha de ' + usuario.email + ' no banco não é um hash bcrypt: ' +
      'o login vai falhar até rodar o UPDATE da seção "Banco de dados" do backend/README.md.');
  }

  if (usuario === undefined || !senhaCorreta) {
    res.status(401).json({ erro: 'E-mail ou senha inválidos.' });
    return;
  }

  // 6) Sucesso: dados do usuário e perfil, sem a senha, e o token de sessão
  //    (Reunião 5) que a tela envia nas requisições seguintes.
  const { token, expiraEm } = emitirToken(usuario.id);

  res.status(200).json({
    mensagem: 'Login realizado com sucesso.',
    token,
    expiraEm: expiraEm.toISOString(),
    usuario: semSenha(usuario)
  });
});

/** Outros métodos em /login: 405 com o cabeçalho Allow, em vez de um 404 enganoso. */
rotas.all('/login', (_req: Request, res: Response) => {
  res.set('Allow', 'POST');
  res.status(405).json({ erro: 'Método não permitido. Use POST /login.' });
});

/**
 * GET /sessao (Reunião 5)
 * As telas chamam ao abrir: confirma que o token guardado no navegador ainda
 * vale e devolve o usuário atualizado. Com 401, a tela volta para o Login.
 */
rotas.get('/sessao', exigirLogin, (_req: Request, res: Response) => {
  res.status(200).json({ usuario: usuarioLogado(res) });
});

/** Outros métodos em /sessao: 405 com o cabeçalho Allow. */
rotas.all('/sessao', (_req: Request, res: Response) => {
  res.set('Allow', 'GET, HEAD');
  res.status(405).json({ erro: 'Método não permitido. Use GET /sessao.' });
});

export default rotas;
