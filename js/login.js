/* ==========================================================================
   Autor: Thiago V Cosmo
   Arquivo: js/login.js
   Tela: Login (html/login.html) — DevTrack | PI-II-TIME28
   Objetivo: validações de formulário em JavaScript (Reunião 3, item 2.1) e
   integração com a API (Reunião 5, item 2.2 — Aluno 1).

   O que este arquivo faz:
   - valida campos obrigatórios (e-mail e senha) antes do envio;
   - valida o formato do e-mail e exige domínio institucional;
   - valida a força da senha (regra definida pela equipe);
   - exibe mensagem de erro clara e específica por campo;
   - bloqueia o envio do formulário enquanto houver campo inválido;
   - revalida em tempo real (ao sair do campo e ao corrigir o conteúdo).

   Itens do 2.1 que NÃO se aplicam a esta tela, e por quê:
   - campos numéricos e intervalos: o login não tem campo numérico;
   - datas: o login não tem campo de data;
   - seleções obrigatórias (select, radio, checkbox): o formulário não tem
     nenhum desses controles.
   O documento é explícito: "não é necessário criar uma validação que não faça
   sentido para a tela". Esses três itens aparecem nas telas de Cadastro de
   Demanda e Detalhes, que têm tipo, prioridade, prazo e horas.

   Reunião 5 — integração com o backend (ver função aoEnviar):
   - com os campos válidos, envia e-mail e senha para POST /login;
   - 200: guarda a sessão (js/sessao.js) e abre o Dashboard, ou a tela que o
     usuário tentou abrir antes de entrar (?retorno=);
   - 400: mostra a mensagem da API no campo indicado em "campos";
   - 401: mostra "E-mail ou senha inválidos." no alerta da tela;
   - servidor fora do ar: mostra o aviso de conexão no mesmo alerta.
   As validações daqui continuam: evitam ida ao servidor com dado errado,
   mas não substituem as do servidor (backend/src/routes/login.routes.ts).
   Depende de js/sessao.js, carregado antes no <head> do login.html.
   ========================================================================== */

(function () {
  'use strict';

  /* ------------------------------------------------------------------
     1) REGRAS DE VALIDAÇÃO (ponto único de configuração)
     Centralizar aqui evita espalhar número mágico pelo código e permite
     mudar a regra da equipe sem mexer na lógica.
     ------------------------------------------------------------------ */
  var REGRAS = {
    // Formato geral de e-mail: algo@algo.tld (sem espaços e com um único @).
    formatoEmail: /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/,

    // Domínio institucional de ensino: .edu, .edu.br, .ac.uk, etc.
    // Para aceitar SOMENTE a PUC-Campinas, troque por: /@puccampinas\.edu\.br$/i
    dominioInstitucional: /@([A-Za-z0-9-]+\.)*(edu|ac)(\.[A-Za-z]{2})?$/i,

    senha: {
      minimo: 8,            // mesmo valor do minlength do HTML
      maiuscula: /[A-Z]/,
      minuscula: /[a-z]/,
      numero: /[0-9]/,
      especial: /[^A-Za-z0-9]/
    }
  };

  /* ------------------------------------------------------------------
     2) VALIDADORES
     Cada validador recebe o valor digitado e devolve sempre o mesmo
     formato: { valido: boolean, mensagem: string }.
     ------------------------------------------------------------------ */

  /* As mensagens abaixo são curtas de propósito: cada uma cabe em UMA linha
     do .campo__erro (largura útil de ~290px no cartão mais estreito). Como o
     CSS reserva exatamente uma linha, mensagem que quebra em duas empurraria
     o botão Entrar para baixo justamente na hora do clique. Medido no
     Chromium com a fonte Inter: todas as mensagens ocupam 1 linha de 320px
     de largura para cima. */

  function validarEmail(valor) {
    var email = valor.trim();

    if (email === '') {
      return erro('Informe seu e-mail institucional.');
    }
    if (!REGRAS.formatoEmail.test(email)) {
      return erro('E-mail inválido. Ex.: nome@puccampinas.edu.br.');
    }
    if (!REGRAS.dominioInstitucional.test(email)) {
      return erro('Use o e-mail institucional (@puccampinas.edu.br).');
    }
    return ok();
  }

  function validarSenha(valor) {
    // A senha não passa por trim: espaço no início ou no fim é caractere válido.
    var senha = valor;

    if (senha === '') {
      return erro('Informe sua senha.');
    }
    if (senha.length < REGRAS.senha.minimo) {
      return erro('A senha deve ter no mínimo ' + REGRAS.senha.minimo + ' caracteres.');
    }

    // Requisitos acumulados: a mensagem lista exatamente o que está faltando,
    // em vez de um genérico "senha fraca". Os rótulos são curtos para o pior
    // caso (os quatro faltando) ainda caber em uma linha. "símbolo" é o
    // "caractere especial" do item 2.1 — nome curto na tela, termo do
    // documento aqui no código.
    var faltando = [];
    if (!REGRAS.senha.maiuscula.test(senha)) { faltando.push('maiúscula'); }
    if (!REGRAS.senha.minuscula.test(senha)) { faltando.push('minúscula'); }
    if (!REGRAS.senha.numero.test(senha))    { faltando.push('número'); }
    if (!REGRAS.senha.especial.test(senha))  { faltando.push('símbolo'); }

    if (faltando.length > 0) {
      return erro('Inclua ' + listar(faltando) + '.');
    }
    return ok();
  }

  function ok() {
    return { valido: true, mensagem: '' };
  }

  function erro(mensagem) {
    return { valido: false, mensagem: mensagem };
  }

  // Junta itens em texto natural: "a, b e c".
  function listar(itens) {
    if (itens.length === 1) { return itens[0]; }
    return itens.slice(0, -1).join(', ') + ' e ' + itens[itens.length - 1];
  }

  /* ------------------------------------------------------------------
     3) CAMPOS DA TELA
     Liga cada input do HTML ao seu validador.
     ------------------------------------------------------------------ */
  var CAMPOS = [
    { id: 'email', validar: validarEmail },
    { id: 'senha', validar: validarSenha }
  ];

  /* ------------------------------------------------------------------
     4) EXIBIÇÃO DAS MENSAGENS
     O html/login.html já traz um <span class="campo__erro" id="erro-<campo>">
     vazio dentro de cada div.campo — é esse elemento que usamos. O CSS lhe dá
     altura mínima de uma linha desde o carregamento, então o texto do erro
     não empurra o campo seguinte nem o botão Entrar quando aparece.
     A criação dinâmica abaixo é só uma rede de segurança, para o caso de a
     tela ser reaproveitada em um HTML que não declare o span.
     ------------------------------------------------------------------ */

  function elementoDeErro(input) {
    var id = 'erro-' + input.id;
    var span = document.getElementById(id);

    if (!span) {
      span = document.createElement('span');
      span.id = id;
      span.className = 'campo__erro';
      span.setAttribute('role', 'alert');   // leitor de tela anuncia a mensagem
      input.parentNode.appendChild(span);   // dentro da div.campo, abaixo do input
    }

    // Liga a mensagem ao input para leitores de tela, sem apagar o que já existe.
    var descrito = (input.getAttribute('aria-describedby') || '').split(/\s+/);
    if (descrito.indexOf(id) === -1) {
      descrito.push(id);
      input.setAttribute('aria-describedby', descrito.join(' ').trim());
    }
    return span;
  }

  function mostrarErro(input, mensagem) {
    elementoDeErro(input).textContent = mensagem;
    input.setAttribute('aria-invalid', 'true');
  }

  function limparErro(input) {
    elementoDeErro(input).textContent = '';
    input.setAttribute('aria-invalid', 'false');
  }

  /* ------------------------------------------------------------------
     5) VALIDAÇÃO DE UM CAMPO E DO FORMULÁRIO INTEIRO
     ------------------------------------------------------------------ */

  function validarCampo(campo) {
    var input = document.getElementById(campo.id);
    if (!input) { return true; }             // campo não existe na tela

    var resultado = campo.validar(input.value);
    if (resultado.valido) {
      limparErro(input);
    } else {
      mostrarErro(input, resultado.mensagem);
    }
    return resultado.valido;
  }

  // Valida todos os campos (sem parar no primeiro erro) e devolve o
  // primeiro input inválido, para receber o foco.
  function validarFormulario() {
    var primeiroInvalido = null;

    CAMPOS.forEach(function (campo) {
      var valido = validarCampo(campo);
      if (!valido && primeiroInvalido === null) {
        primeiroInvalido = document.getElementById(campo.id);
      }
    });

    return primeiroInvalido;
  }

  /* ------------------------------------------------------------------
     6) FEEDBACK DE SUCESSO E ALERTA GERAL
     Sucesso: login aceito (ou saída do sistema). Alerta: erro que não é de
     um campo só (credenciais, servidor fora do ar, sessão expirada).
     ------------------------------------------------------------------ */

  function elementoDeSucesso(formulario) {
    var div = document.getElementById('mensagem-sucesso');

    if (!div) {
      div = document.createElement('div');
      div.id = 'mensagem-sucesso';
      div.className = 'alerta-sucesso';
      div.setAttribute('role', 'status');
      div.hidden = true;
      formulario.parentNode.insertBefore(div, formulario);
    }
    return div;
  }

  function mostrarSucesso(formulario, texto) {
    var div = elementoDeSucesso(formulario);
    div.textContent = texto;
    div.hidden = false;
  }

  function esconderSucesso(formulario) {
    elementoDeSucesso(formulario).hidden = true;
  }

  /* O alerta #erro-credenciais já existe no HTML. O texto vem da API, para a
     tela mostrar exatamente o motivo devolvido pelo servidor. */
  function mostrarAlerta(texto) {
    var alerta = document.getElementById('erro-credenciais');
    if (!alerta) { return; }
    var spanTexto = document.getElementById('erro-credenciais-texto') ||
      alerta.querySelectorAll('span')[1];
    if (spanTexto) { spanTexto.textContent = texto; }
    alerta.hidden = false;
  }

  function esconderAlerta() {
    var alerta = document.getElementById('erro-credenciais');
    if (alerta) { alerta.hidden = true; }
  }

  /* ------------------------------------------------------------------
     7) RETORNO DE OUTRAS TELAS (parâmetros da URL)
     js/sessao.js manda para cá com ?motivo=expirada (token vencido) ou
     ?motivo=saiu (botão Sair), e com ?retorno=<tela> para voltar depois.
     ------------------------------------------------------------------ */

  function parametro(nome) {
    var resultado = new RegExp('[?&]' + nome + '=([^&#]*)').exec(window.location.search);
    if (!resultado) { return null; }
    try {
      return decodeURIComponent(resultado[1].replace(/\+/g, ' '));
    } catch (e) {
      return null;
    }
  }

  /** Tela que abre depois do login: a de retorno (se for segura) ou o Dashboard. */
  function destinoDepoisDoLogin() {
    // URLSearchParams já decodifica valores como editar-demanda.html%3Fid%3D1.
    var retorno = new URLSearchParams(window.location.search).get('retorno');
    var sessao = window.DevTrack && window.DevTrack.sessao;

    if (!retorno) {
      return sessao && sessao.paginaInicial ? sessao.paginaInicial : 'dashboard.html';
    }

    // Mantém a validação de destino interno para impedir redirecionamentos externos.
    return sessao && typeof sessao.destinoSeguro === 'function'
      ? sessao.destinoSeguro(retorno)
      : 'dashboard.html';
  }

  /* ------------------------------------------------------------------
     8) LIGAÇÃO COM A PÁGINA
     ------------------------------------------------------------------ */

  function iniciar() {
    var formulario = document.querySelector('.login__formulario');
    if (!formulario) { return; }

    // Já autenticado (ex.: voltou pelo histórico do navegador): não pede o
    // login de novo, segue direto para o sistema.
    if (window.DevTrack && window.DevTrack.sessao.obter()) {
      window.location.replace(destinoDepoisDoLogin());
      return;
    }

    var motivo = parametro('motivo');
    if (motivo === 'expirada') {
      mostrarAlerta('Sua sessão expirou. Entre novamente para continuar.');
    } else if (motivo === 'saiu') {
      mostrarSucesso(formulario, 'Você saiu do sistema.');
    }

    // Desliga as bolhas nativas do navegador: as mensagens passam a ser
    // as nossas, em português e iguais em todos os navegadores.
    formulario.setAttribute('novalidate', 'novalidate');

    CAMPOS.forEach(function (campo) {
      var input = document.getElementById(campo.id);
      if (!input) { return; }

      // Ao sair do campo: valida o que foi digitado. A exceção é quando o
      // foco está indo para o botão Entrar — nesse caso quem valida é o
      // submit, que já cuida de todos os campos de uma vez.
      input.addEventListener('blur', function (evento) {
        var indoParaEnvio = evento.relatedTarget && evento.relatedTarget.type === 'submit';
        if (indoParaEnvio) { return; }
        validarCampo(campo);
      });

      // Ao digitar: só revalida se o campo já estava marcado como inválido,
      // para não acusar erro enquanto a pessoa ainda está escrevendo.
      input.addEventListener('input', function () {
        if (input.getAttribute('aria-invalid') === 'true') {
          validarCampo(campo);
        }
      });
    });

    formulario.addEventListener('submit', function (evento) {
      // O envio é sempre interrompido primeiro: só segue adiante se tudo
      // estiver válido. É isto que bloqueia o submit com campo inválido.
      evento.preventDefault();

      // Um envio já em andamento: ignora cliques repetidos no Entrar.
      if (formulario.getAttribute('aria-busy') === 'true') { return; }

      esconderSucesso(formulario);
      esconderAlerta();

      var primeiroInvalido = validarFormulario();

      if (primeiroInvalido) {
        primeiroInvalido.focus();   // leva a pessoa direto ao campo com problema
        return;
      }

      aoEnviar(formulario);
    });
  }

  /* ------------------------------------------------------------------
     9) ENVIO PARA A API (Reunião 5)
     ------------------------------------------------------------------ */

  /* Trava o botão durante o envio: evita login duplicado e mostra que algo
     está acontecendo enquanto o servidor responde. */
  function marcarEnviando(formulario, enviando) {
    var botao = formulario.querySelector('button[type="submit"]');
    formulario.setAttribute('aria-busy', enviando ? 'true' : 'false');
    if (!botao) { return; }
    if (!botao.getAttribute('data-texto-original')) {
      botao.setAttribute('data-texto-original', botao.textContent.trim());
    }
    botao.disabled = enviando;
    botao.textContent = enviando ? 'Entrando...' : botao.getAttribute('data-texto-original');
  }

  /* Caso válido: envia e-mail e senha para POST /login. */
  function aoEnviar(formulario) {
    var inputEmail = document.getElementById('email');
    var inputSenha = document.getElementById('senha');

    if (!window.DevTrack) {
      mostrarAlerta('Erro ao carregar a tela (js/sessao.js). Recarregue a página.');
      return;
    }

    marcarEnviando(formulario, true);

    window.DevTrack.api('/login', {
      metodo: 'POST',
      autenticar: false,
      corpo: { email: inputEmail.value.trim(), senha: inputSenha.value }
    })
      .then(function (resposta) {
        if (!window.DevTrack.sessao.salvar(resposta)) {
          marcarEnviando(formulario, false);
          mostrarAlerta('O navegador bloqueou o armazenamento local. ' +
            'Libere os dados do site (ou saia da janela anônima) para entrar.');
          return;
        }
        mostrarSucesso(formulario, 'Bem-vindo(a), ' + resposta.usuario.nome + '! Abrindo o sistema...');
        window.location.assign(destinoDepoisDoLogin());
      })
      .catch(function (erro) {
        marcarEnviando(formulario, false);
        tratarErroDoLogin(erro, inputEmail, inputSenha);
      });
  }

  /* Exibe o erro devolvido pela API no lugar certo da tela. */
  function tratarErroDoLogin(erro, inputEmail, inputSenha) {
    var mensagem = erro && erro.mensagem ? erro.mensagem : 'Não foi possível entrar. Tente novamente.';

    // 400 com "campos": a API diz qual campo está errado -> mensagem no campo.
    if (erro && erro.status === 400 && erro.campos && erro.campos.length > 0) {
      var primeiro = null;
      erro.campos.forEach(function (nome) {
        var input = nome === 'email' ? inputEmail : (nome === 'senha' ? inputSenha : null);
        if (!input) { return; }
        mostrarErro(input, mensagem);
        if (!primeiro) { primeiro = input; }
      });
      if (primeiro) {
        primeiro.focus();
        return;
      }
    }

    // 401: credenciais recusadas. Mantém o e-mail, limpa a senha para nova
    // tentativa e leva o foco até ela.
    if (erro && erro.status === 401) {
      mostrarAlerta(mensagem);
      inputSenha.value = '';
      inputSenha.focus();
      return;
    }

    // Demais casos (400 sem campo, servidor fora do ar, 500): alerta geral.
    mostrarAlerta(mensagem);
  }

  // O script usa defer no HTML, mas a checagem abaixo garante o
  // funcionamento mesmo se alguém mover a tag <script> para o <head>.
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar);
  } else {
    iniciar();
  }
})();
