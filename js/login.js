/* ==========================================================================
   Autor: Thiago V Cosmo
   Arquivo: js/login.js
   Tela: Login (html/login.html) — DevTrack | PI-II-TIME28
   Objetivo: validações de formulário em JavaScript (Reunião 3, item 2.1).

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

   Observação: enquanto o servidor Node não estiver integrado, o envio é
   apenas simulado (ver função aoEnviar, no final do arquivo).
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
     6) FEEDBACK DE SUCESSO
     Enquanto não existe back-end, o caso válido precisa de retorno visível
     para a demonstração.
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

  /* ------------------------------------------------------------------
     7) LIGAÇÃO COM A PÁGINA
     ------------------------------------------------------------------ */

  function iniciar() {
    var formulario = document.querySelector('.login__formulario');
    if (!formulario) { return; }

    // Desliga as bolhas nativas do navegador: as mensagens passam a ser
    // as nossas, em português e iguais em todos os navegadores.
    formulario.setAttribute('novalidate', 'novalidate');

    // Alerta genérico de credenciais que já existe no HTML (uso futuro,
    // quando o servidor responder "e-mail ou senha inválidos").
    var alertaCredenciais = document.getElementById('erro-credenciais');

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

      esconderSucesso(formulario);
      if (alertaCredenciais) { alertaCredenciais.hidden = true; }

      var primeiroInvalido = validarFormulario();

      if (primeiroInvalido) {
        primeiroInvalido.focus();   // leva a pessoa direto ao campo com problema
        return;
      }

      aoEnviar(formulario);
    });
  }

  /* Caso válido. Quando o servidor Node estiver no ar, é aqui que entra o
     envio real (fetch para a rota de login) e o tratamento da resposta. */
  function aoEnviar(formulario) {
    mostrarSucesso(formulario, 'Dados validados com sucesso. Enviando para o servidor...');
    console.log('[login] Formulário válido — pronto para enviar ao servidor.');
  }

  // O script usa defer no HTML, mas a checagem abaixo garante o
  // funcionamento mesmo se alguém mover a tag <script> para o <head>.
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar);
  } else {
    iniciar();
  }
})();
