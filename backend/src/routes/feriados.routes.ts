/* ==========================================================================
   Autor: Bruno Duarte Locatelli
   Arquivo: backend/src/routes/feriados.routes.ts
   Projeto: DevTrack | PI-II-TIME28
   Objetivo: API de feriados (tarefa de finalização do Bruno).

   GET /feriados?ano=2026
     200 [{ data, nome, tipo }]       feriados nacionais do ano
     400 ano inválido (não é inteiro de 4 dígitos, fora de 1900–2199 ou repetido)
     502 BrasilAPI fora do ar e ano ainda não está no cache
     Sem ?ano, usa o ano atual.

   GET /feriados/verificar?data=2026-11-20
     200 { data, feriado, nome, fimDeSemana, diaUtil }
     400 data ausente ou inválida (formato AAAA-MM-DD, data real)
     502 BrasilAPI fora do ar
   ========================================================================== */

import { Router, type Request, type Response } from 'express';
import {
  ANO_MAXIMO,
  ANO_MINIMO,
  ErroFonteFeriados,
  listarFeriados,
  verificarData,
} from '../repositories/feriados.repository.js';

const rotas = Router();

/** Responde 502 para falha da fonte externa; outros erros sobem como 500. */
function tratarErro(erro: unknown, res: Response): void {
  if (erro instanceof ErroFonteFeriados) {
    res.status(502).json({ erro: 'Serviço de feriados indisponível no momento. Tente novamente.' });
    return;
  }
  console.error(erro);
  res.status(500).json({ erro: 'Erro interno ao consultar feriados.' });
}

/** Valida "AAAA-MM-DD" e confere se a data existe (recusa 2026-02-30). */
function dataValida(texto: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto)) return false;
  const data = new Date(`${texto}T12:00:00Z`);
  return !Number.isNaN(data.getTime()) && data.toISOString().slice(0, 10) === texto;
}

rotas.get('/feriados', async (req: Request, res: Response) => {
  const { ano } = req.query;
  let anoEscolhido = new Date().getFullYear();

  if (ano !== undefined && ano !== '') {
    if (typeof ano !== 'string') {
      res.status(400).json({ erro: 'Informe um único valor no parâmetro ano.' });
      return;
    }
    const numero = Number(ano);
    if (!/^\d{4}$/.test(ano) || numero < ANO_MINIMO || numero > ANO_MAXIMO) {
      res.status(400).json({ erro: `O ano deve ser um número entre ${ANO_MINIMO} e ${ANO_MAXIMO}.` });
      return;
    }
    anoEscolhido = numero;
  }

  try {
    res.json(await listarFeriados(anoEscolhido));
  } catch (erro) {
    tratarErro(erro, res);
  }
});

rotas.get('/feriados/verificar', async (req: Request, res: Response) => {
  const { data } = req.query;

  if (typeof data !== 'string' || !dataValida(data)) {
    res.status(400).json({ erro: 'Informe uma data válida no formato AAAA-MM-DD.' });
    return;
  }
  const ano = Number(data.slice(0, 4));
  if (ano < ANO_MINIMO || ano > ANO_MAXIMO) {
    res.status(400).json({ erro: `O ano deve estar entre ${ANO_MINIMO} e ${ANO_MAXIMO}.` });
    return;
  }

  try {
    res.json(await verificarData(data));
  } catch (erro) {
    tratarErro(erro, res);
  }
});

export default rotas;
