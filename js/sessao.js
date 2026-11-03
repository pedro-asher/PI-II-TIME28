/* ==========================================================================
   Autor: Thiago V Cosmo
   Arquivo: js/sessao.js
   Projeto: DevTrack | PI-II-TIME28
   Objetivo: manter o usuário autenticado ao navegar pelo sistema e
   centralizar as chamadas à API (Reunião 5, item 2.2 — Aluno 1).

   Incluído no <head> de TODAS as telas, antes do script da própria tela:
     <script src="../js/sessao.js"></script>

   O que este arquivo faz:
   1. guarda a sessão devolvida pelo POST /login (token + usuário) no
      navegador e a apaga no "Sair" ou quando o token vence;
   2. protege as telas: sem sessão, qualquer tela que não seja o Login volta
      para login.html, lembrando a página pedida para voltar a ela depois;
   3. mostra no cabeçalho quem está logado e liga o link "Sair";
   4. confere com o servidor (GET /sessao) se o token ainda vale;
   5. oferece DevTrack.api(), um fetch pronto para as outras telas: monta a
      URL da API, envia o token, lê o JSON e transforma respostas de erro
      (400, 401, 403, 404...) em um erro com a mensagem da API, para a tela
      exibir ao usuário em vez de só registrar no console.

   Uso nas outras telas (exemplo):
     DevTrack.api('/demandas?status=Aberta')
       .then(function (dados) { ... })
       .catch(function (erro) { mostrarMensagem(erro.mensagem); });

     DevTrack.sessao.usuario()   // { id, nome, email, perfil } de quem logou

   Sem módulos ES nem bibliotecas: um script comum, que funciona também com
   o HTML aberto direto do disco.
   ========================================================================== */

(function (global) {
  'use strict';

  /* ------------------------------------------------------------------
     1) CONFIGURAÇÃO
     ------------------------------------------------------------------ */

  /** Chave do armazenamento local onde a sessão fica guardada. */
  var CHAVE_SESSAO = 'devtrack.sessao';

  /** Porta padrão do backend (backend/src/config/env.ts). */
  var PORTA_API = 3000;

  /** Portas usadas pelo Live Server do VS Code. */
  var PORTAS_LIVE_SERVER = ['5500', '5501', '5502'];

  /** Tela de Login e tela inicial depois do login (mesma pasta html/). */
  var PAGINA_LOGIN = 'login.html';
  var PAGINA_INICIAL = 'dashboard.html';

  /**
   * Endereço da API.
   * - Tela aberta pelo próprio servidor (http://localhost:3000/html/...):
   *   a API está na mesma origem.
   * - Tela aberta pelo Live Server ou direto do disco (file://): a API fica
   *   em http://localhost:3000 (o servidor libera o CORS dessas origens).
   * - Para apontar para outro lugar, defina window.DEVTRACK_API_URL antes
   *   de carregar este arquivo.
   */
  function descobrirUrlApi() {
    if (typeof global.DEVTRACK_API_URL === 'string' && global.DEVTRACK_API_URL !== '') {
      return global.DEVTRACK_API_URL.replace(/\/+$/, '');
    }
    var protocolo = global.location.protocol;
    var servidoPeloBackend = (protocolo === 'http:' || protocolo === 'https:') &&
      PORTAS_LIVE_SERVER.indexOf(global.location.port) === -1;

    return servidoPeloBackend ? global.location.origin : 'http://localhost:' + PORTA_API;
  }

  var URL_API = descobrirUrlApi();

  /* ------------------------------------------------------------------
     2) ARMAZENAMENTO DA SESSÃO
     localStorage: a sessão vale também em outra aba (ex.: abrir os
     detalhes de uma demanda em nova aba). O próprio token tem validade de
     8 horas, conferida aqui e no servidor. Todo acesso fica em try/catch:
     em janela anônima com armazenamento bloqueado, o sistema avisa em vez
     de quebrar.
     ------------------------------------------------------------------ */

  function lerArmazenado() {
    try {
      var texto = global.localStorage.getItem(CHAVE_SESSAO);
      return texto ? JSON.parse(texto) : null;
    } catch (e) {
      return null;
    }
  }

  /** Sessão atual, ou null se não houver ou se o token já venceu. */
  function obterSessao() {
    var sessao = lerArmazenado();

    var formatoValido = sessao && typeof sessao.token === 'string' &&
      sessao.usuario && typeof sessao.usuario.nome === 'string';
    if (!formatoValido) { return null; }

    var vence = Date.parse(sessao.expiraEm);
    if (!isNaN(vence) && vence <= Date.now()) {
      encerrarSessao();
      return null;
    }
    return sessao;
  }

  /** Guarda a resposta de sucesso do POST /login. Devolve false se não conseguiu. */
  function salvarSessao(resposta) {
    try {
      global.localStorage.setItem(CHAVE_SESSAO, JSON.stringify({
        token: resposta.token,
        expiraEm: resposta.expiraEm,
        usuario: resposta.usuario
      }));
      return true;
    } catch (e) {
      return false;
    }
  }

  function encerrarSessao() {
    try {
      global.localStorage.removeItem(CHAVE_SESSAO);
    } catch (e) { /* nada a apagar */ }
  }

  /** Atualiza só os dados do usuário (ex.: perfil alterado no banco). */
  function atualizarUsuario(usuario) {
    var sessao = obterSessao();
    if (!sessao) { return; }
    sessao.usuario = usuario;
    salvarSessao(sessao);
  }

  /* ------------------------------------------------------------------
     3) NAVEGAÇÃO ENTRE TELAS
     ------------------------------------------------------------------ */

  /** Nome do arquivo da tela atual, ex.: "dashboard.html". */
  function paginaAtual() {
    var partes = global.location.pathname.split('/');
    return partes[partes.length - 1] || '';
  }

  function estaNoLogin() {
    return paginaAtual() === PAGINA_LOGIN;
  }

  /**
   * Página de retorno depois do login. Só aceita um arquivo .html da mesma
   * pasta (com query opcional): um link malicioso como
   * login.html?retorno=https://site-falso.com não leva o usuário para fora.
   */
  function destinoSeguro(retorno) {
    if (typeof retorno === 'string' && /^[a-z0-9-]+\.html(\?[^#]*)?$/i.test(retorno) &&
        retorno.indexOf(PAGINA_LOGIN) !== 0) {
      return retorno;
    }
    return PAGINA_INICIAL;
  }

  /** Volta para o Login. motivo: "expirada" ou "saiu" (mensagem na tela). */
  function irParaLogin(motivo) {
    var parametros = [];
    if (motivo) { parametros.push('motivo=' + encodeURIComponent(motivo)); }

    // Guarda a tela atual para voltar a ela depois de entrar de novo.
    if (!estaNoLogin() && motivo !== 'saiu') {
      parametros.push('retorno=' + encodeURIComponent(paginaAtual() + global.location.search));
    }
    global.location.replace(PAGINA_LOGIN + (parametros.length ? '?' + parametros.join('&') : ''));
  }

  function sair() {
    encerrarSessao();
    irParaLogin('saiu');
  }

  /* ------------------------------------------------------------------
     4) CHAMADAS À API
     ------------------------------------------------------------------ */

  /**
   * Erro de uma chamada à API, com o que a tela precisa para exibir:
   *   status   código HTTP (0 = servidor fora do ar / sem conexão)
   *   mensagem texto para o usuário (vem do campo "erro" da API)
   *   campos   lista de campos inválidos, quando a API informa (400)
   *   dados    corpo completo da resposta
   */
  function ErroApi(status, mensagem, dados) {
    this.name = 'ErroApi';
    this.status = status;
    this.mensagem = mensagem;
    this.message = mensagem;
    this.dados = dados || null;
    this.campos = dados && Array.isArray(dados.campos) ? dados.campos : [];
  }
  ErroApi.prototype = Object.create(Error.prototype);
  ErroApi.prototype.constructor = ErroApi;

  /** Mensagem padrão quando a API não manda uma. */
  function mensagemPadrao(status) {
    if (status === 401) { return 'Sessão inválida ou expirada. Faça login novamente.'; }
    if (status === 403) { return 'Você não tem permissão para esta ação.'; }
    if (status === 404) { return 'Registro não encontrado.'; }
    if (status >= 500) { return 'Erro no servidor. Tente novamente em instantes.'; }
    return 'Não foi possível concluir a operação (código ' + status + ').';
  }

  /**
   * fetch para a API do DevTrack. Devolve uma Promise com o JSON da resposta.
   *   caminho  ex.: '/demandas/3'
   *   opcoes   { metodo: 'GET' | 'POST' | ..., corpo: objeto (vira JSON),
   *              autenticar: false para NÃO enviar o token (ex.: o login) }
   * Respostas fora da faixa 2xx viram ErroApi (ver acima). Um 401 com token
   * enviado significa sessão vencida: a sessão é apagada e a tela volta para
   * o Login.
   */
  function api(caminho, opcoes) {
    opcoes = opcoes || {};
    var cabecalhos = { Accept: 'application/json' };
    var sessao = opcoes.autenticar === false ? null : obterSessao();

    if (sessao) { cabecalhos.Authorization = 'Bearer ' + sessao.token; }

    var configuracao = { method: opcoes.metodo || 'GET', headers: cabecalhos };
    if (opcoes.corpo !== undefined) {
      cabecalhos['Content-Type'] = 'application/json';
      configuracao.body = JSON.stringify(opcoes.corpo);
    }

    return global.fetch(URL_API + caminho, configuracao)
      .catch(function () {
        // fetch só rejeita quando nem chegou resposta: servidor desligado,
        // endereço errado ou CORS recusado.
        throw new ErroApi(0, 'Não foi possível conectar ao servidor. ' +
          'Verifique se a API está no ar (npm start na pasta backend).');
      })
      .then(function (resposta) {
        // Nem toda resposta tem corpo JSON (ex.: 204). Lê como texto e tenta converter.
        return resposta.text().then(function (texto) {
          var dados = null;
          try { dados = texto ? JSON.parse(texto) : null; } catch (e) { dados = null; }

          if (resposta.ok) { return dados; }

          var mensagem = dados && typeof dados.erro === 'string' ? dados.erro : mensagemPadrao(resposta.status);

          if (resposta.status === 401 && sessao) {
            encerrarSessao();
            irParaLogin('expirada');
          }
          throw new ErroApi(resposta.status, mensagem, dados);
        });
      });
  }

  /* ------------------------------------------------------------------
     5) CABEÇALHO: QUEM ESTÁ LOGADO + SAIR
     ------------------------------------------------------------------ */

  /** "Líder de Projeto" -> "lider-de-projeto" (para CSS e regras de tela). */
  function slug(texto) {
    return String(texto).normalize('NFD').replace(/[̀-ͯ]/g, '')
      .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }

  function criarIdentificacao(usuario) {
    var span = document.createElement('span');
    span.className = 'sessao-usuario';
    span.id = 'sessao-usuario';

    var nome = document.createElement('strong');
    nome.className = 'sessao-usuario__nome';
    nome.textContent = usuario.nome;

    var perfil = document.createElement('span');
    perfil.className = 'sessao-usuario__perfil';
    perfil.textContent = usuario.perfil;

    span.appendChild(nome);
    span.appendChild(perfil);
    return span;
  }

  function ehLinkSair(elemento) {
    return elemento.getAttribute('data-acao') === 'sair' || elemento.textContent.trim() === 'Sair';
  }

  /**
   * Mostra o usuário logado. Telas com <header><nav> (Dashboard, Listagem)
   * recebem a identificação dentro do menu, ao lado do "Sair". Telas sem
   * menu (Cadastro, Detalhes) recebem uma barra fina no topo, com o botão Sair.
   */
  function montarCabecalho(usuario) {
    // Perfil disponível para CSS e para as regras de permissão de cada tela:
    // <html data-perfil="administrador | lider-de-projeto | membro-da-equipe">
    document.documentElement.setAttribute('data-perfil', slug(usuario.perfil));

    var antiga = document.getElementById('sessao-usuario');
    if (antiga) { antiga.parentNode.removeChild(antiga); }

    var menu = document.querySelector('header nav');
    var linksSair = [];

    if (menu) {
      var links = menu.querySelectorAll('a, button');
      for (var i = 0; i < links.length; i++) {
        if (ehLinkSair(links[i])) { linksSair.push(links[i]); }
      }
      var identificacao = criarIdentificacao(usuario);
      menu.insertBefore(identificacao, linksSair[0] || null);
    } else {
      var barra = document.getElementById('barra-sessao');
      if (!barra) {
        barra = document.createElement('div');
        barra.id = 'barra-sessao';
        barra.className = 'barra-sessao';
        barra.setAttribute('role', 'region');
        barra.setAttribute('aria-label', 'Sessão');

        var botao = document.createElement('button');
        botao.type = 'button';
        botao.className = 'barra-sessao__sair';
        botao.textContent = 'Sair';
        barra.appendChild(botao);
        document.body.insertBefore(barra, document.body.firstChild);
      }
      barra.insertBefore(criarIdentificacao(usuario), barra.firstChild);
      linksSair.push(barra.querySelector('.barra-sessao__sair'));
    }

    linksSair.forEach(function (link) {
      if (link.getAttribute('data-sessao-ligado')) { return; }
      link.setAttribute('data-sessao-ligado', 'sim');
      link.addEventListener('click', function (evento) {
        evento.preventDefault();
        sair();
      });
    });
  }

  /* ------------------------------------------------------------------
     6) PROTEÇÃO DAS TELAS (roda assim que o script carrega)
     ------------------------------------------------------------------ */

  var sessaoInicial = obterSessao();

  if (!estaNoLogin()) {
    if (!sessaoInicial) {
      // Sem sessão: volta ao Login antes mesmo de desenhar a tela.
      irParaLogin();
    } else {
      var aoCarregar = function () {
        montarCabecalho(sessaoInicial.usuario);

        // Confere o token no servidor. 401 já é tratado em api() (volta ao
        // Login); se o servidor estiver fora do ar, a tela segue e os
        // próprios pedidos dela exibem o erro de conexão.
        api('/sessao').then(function (dados) {
          if (dados && dados.usuario) {
            atualizarUsuario(dados.usuario);
            montarCabecalho(dados.usuario);
          }
        }).catch(function (erro) {
          if (erro.status !== 401) { console.warn('[sessao] ' + erro.mensagem); }
        });
      };

      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', aoCarregar);
      } else {
        aoCarregar();
      }
    }
  }

  /* ------------------------------------------------------------------
     7) O QUE FICA DISPONÍVEL PARA AS TELAS
     ------------------------------------------------------------------ */
  global.DevTrack = global.DevTrack || {};
  global.DevTrack.urlApi = URL_API;
  global.DevTrack.api = api;
  global.DevTrack.ErroApi = ErroApi;
  global.DevTrack.sessao = {
    obter: obterSessao,
    salvar: salvarSessao,
    encerrar: encerrarSessao,
    sair: sair,
    usuario: function () {
      var sessao = obterSessao();
      return sessao ? sessao.usuario : null;
    },
    destinoSeguro: destinoSeguro,
    paginaInicial: PAGINA_INICIAL
  };
})(window);
