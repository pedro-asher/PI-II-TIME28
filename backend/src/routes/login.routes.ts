/* ==========================================================================
   Autor: Thiago V Cosmo
   Arquivo: backend/src/routes/login.routes.ts
   Projeto: DevTrack | PI-II-TIME28
   Objetivo: POST /login, a rota da tela de Login (Reunião 4, item 2.2 —
   parte individual do Aluno 1).

   Versão inicial pedida nesta etapa: confere e-mail e senha com os usuários
   de teste e devolve os dados do usuário com o perfil, sem a senha. Ainda não
   há token nem sessão; o controle de permissões por perfil fica para as
   próximas etapas.

   As validações da tela (js/login.js) não substituem as daqui: a API recusa
   dados inválidos mesmo quando a requisição não vem da tela.

   Respostas:
     200  credenciais corretas -> { mensagem, usuario: { id, nome, email, perfil } }
     400  corpo ausente, campo obrigatório vazio, tipo errado ou e-mail malformado
     401  e-mail não cadastrado ou senha errada (a mesma mensagem para os dois)
     405  qualquer outro método em /login
   ========================================================================== */

import { createHash, timingSafeEqual } from 'node:crypto';
import { Router, type Request, type Response } from 'express';
import { buscarUsuarioPorEmail, semSenha } from '../repositories/usuarios.repository.js';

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
 * Compara a senha digitada com a cadastrada em tempo constante.
 * Os dois lados passam pelo SHA-256 antes porque o timingSafeEqual exige
 * tamanhos iguais. Com uma comparação comum (===), o tempo de resposta
 * varia conforme o número de caracteres iniciais corretos.
 * Quando o banco entrar, a senha cadastrada vira hash e só esta função muda.
 */
function senhaConfere(digitada: string, cadastrada: string): boolean {
  const a = createHash('sha256').update(digitada).digest();
  const b = createHash('sha256').update(cadastrada).digest();
  return timingSafeEqual(a, b);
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

  // 5) Conferência das credenciais. Mesmo sem usuário com esse e-mail, a
  //    comparação de senha roda, para o tempo de resposta não indicar quais
  //    e-mails estão cadastrados. A mensagem também é uma só nos dois casos.
  const usuario = await buscarUsuarioPorEmail(emailNormalizado);
  const senhaCorreta = senhaConfere(senha, usuario?.senha ?? '');

  if (usuario === undefined || !senhaCorreta) {
    res.status(401).json({ erro: 'E-mail ou senha inválidos.' });
    return;
  }

  // 6) Sucesso: dados do usuário e perfil, sem a senha.
  res.status(200).json({
    mensagem: 'Login realizado com sucesso.',
    usuario: semSenha(usuario)
  });
});

/** Outros métodos em /login: 405 com o cabeçalho Allow, em vez de um 404 enganoso. */
rotas.all('/login', (_req: Request, res: Response) => {
  res.set('Allow', 'POST');
  res.status(405).json({ erro: 'Método não permitido. Use POST /login.' });
});

export default rotas;
