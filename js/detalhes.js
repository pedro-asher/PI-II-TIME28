/* Autor: João Vitor Iha — PI-II-TIME 28 */
/* js/detalhes.js — Validações e comportamento da tela de Detalhes da Demanda.
   Valida o formulário "Registrar atualização" (status, horas, data e comentário),
   mostra mensagens de erro claras e só aceita o envio quando tudo está válido. */

(function () {
  "use strict";

  /* ------------------------------------------------------------
     Regras da tela (centralizadas para facilitar ajustes)
     ------------------------------------------------------------ */

  // Status aceitos pelo escopo do PI2 (valor do option -> texto exibido)
  var STATUS_PERMITIDOS = {
    "aberta": "Aberta",
    "em-andamento": "Em Andamento",
    "em-revisao": "Em Revisão",
    "concluida": "Concluída",
    "cancelada": "Cancelada"
  };

  // Uma demanda concluída ou cancelada não volta para outro status nesta etapa
  var STATUS_FINAIS = ["concluida", "cancelada"];

  var HORAS_MIN = 0.5;
  var HORAS_MAX = 12;
  var COMENTARIO_MIN = 10;
  var COMENTARIO_MAX = 500;

  /* ------------------------------------------------------------
     Referências aos elementos da página
     ------------------------------------------------------------ */
  var form = document.getElementById("form-atualizacao");
  var campoStatus = document.getElementById("status");
  var campoHoras = document.getElementById("horas");
  var campoData = document.getElementById("data-apontamento");
  var campoComentario = document.getElementById("comentario");
  var contador = document.getElementById("contador-comentario");
  var msgErro = document.getElementById("msg-erro");
  var msgSucesso = document.getElementById("msg-sucesso");
  var textoSucesso = document.getElementById("texto-sucesso");
  var badge = document.getElementById("badge-status");
  var listaHistorico = document.getElementById("lista-historico");
  var dataAbertura = document.getElementById("data-abertura").getAttribute("data-iso");

  /* ------------------------------------------------------------
     Funções auxiliares
     ------------------------------------------------------------ */

  // Data de hoje no formato AAAA-MM-DD (fuso local, não UTC)
  function hojeISO() {
    var d = new Date();
    var mes = String(d.getMonth() + 1).padStart(2, "0");
    var dia = String(d.getDate()).padStart(2, "0");
    return d.getFullYear() + "-" + mes + "-" + dia;
  }

  // Converte AAAA-MM-DD em DD/MM/AAAA para mostrar ao usuário
  function formatarData(iso) {
    var p = iso.split("-");
    return p[2] + "/" + p[1] + "/" + p[0];
  }

  // Confere se AAAA-MM-DD é uma data real (ex.: rejeita 31/02)
  function dataExiste(iso) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
    var p = iso.split("-").map(Number);
    var d = new Date(p[0], p[1] - 1, p[2]);
    return d.getFullYear() === p[0] && d.getMonth() === p[1] - 1 && d.getDate() === p[2];
  }

  // Mostra (ou limpa, com mensagem vazia) o erro de um campo
  function definirErro(campo, mensagem) {
    var span = document.getElementById("erro-" + campo.id.replace("-apontamento", ""));
    span.textContent = mensagem;
    campo.classList.toggle("campo--invalido", mensagem !== "");
    campo.setAttribute("aria-invalid", mensagem !== "" ? "true" : "false");
    return mensagem === "";
  }

  /* ------------------------------------------------------------
     Validações de cada campo — retornam true quando o campo é válido
     ------------------------------------------------------------ */

  function validarStatus() {
    var valor = campoStatus.value;
    var atual = badge.getAttribute("data-status");

    if (valor === "") {
      return definirErro(campoStatus, "Selecione um status.");
    }
    if (!STATUS_PERMITIDOS.hasOwnProperty(valor)) {
      return definirErro(campoStatus, "Status inválido. Use apenas os status previstos.");
    }
    if (STATUS_FINAIS.indexOf(atual) !== -1 && valor !== atual) {
      return definirErro(campoStatus, "A demanda já está " + STATUS_PERMITIDOS[atual].toLowerCase() + " e não pode mudar de status.");
    }
    return definirErro(campoStatus, "");
  }

  function validarHoras() {
    var texto = campoHoras.value.trim().replace(",", ".");

    if (texto === "") {
      return definirErro(campoHoras, "Informe as horas trabalhadas.");
    }
    // Apenas números, com no máximo uma casa decimal (ex.: 2, 1.5, 0,5)
    if (!/^\d+(\.\d)?$/.test(texto)) {
      return definirErro(campoHoras, "Digite um número válido, ex.: 1,5.");
    }
    var horas = parseFloat(texto);
    if (horas < HORAS_MIN || horas > HORAS_MAX) {
      return definirErro(campoHoras, "As horas devem ficar entre 0,5 e " + HORAS_MAX + ".");
    }
    if ((horas * 10) % 5 !== 0) {
      return definirErro(campoHoras, "Use intervalos de meia hora (ex.: 1 ou 1,5).");
    }
    return definirErro(campoHoras, "");
  }

  function validarData() {
    var valor = campoData.value;

    if (valor === "") {
      return definirErro(campoData, "Informe a data do apontamento.");
    }
    if (!dataExiste(valor)) {
      return definirErro(campoData, "Data inválida.");
    }
    if (valor < dataAbertura) {
      return definirErro(campoData, "A data não pode ser anterior à abertura (" + formatarData(dataAbertura) + ").");
    }
    if (valor > hojeISO()) {
      return definirErro(campoData, "A data não pode estar no futuro.");
    }
    return definirErro(campoData, "");
  }

  function validarComentario() {
    var tamanho = campoComentario.value.trim().length;

    if (tamanho === 0) {
      return definirErro(campoComentario, "Escreva um comentário sobre a atualização.");
    }
    if (tamanho < COMENTARIO_MIN) {
      return definirErro(campoComentario, "O comentário precisa ter pelo menos " + COMENTARIO_MIN + " caracteres (faltam " + (COMENTARIO_MIN - tamanho) + ").");
    }
    if (tamanho > COMENTARIO_MAX) {
      return definirErro(campoComentario, "O comentário pode ter no máximo " + COMENTARIO_MAX + " caracteres.");
    }
    return definirErro(campoComentario, "");
  }

  /* ------------------------------------------------------------
     Ações executadas após um envio válido
     ------------------------------------------------------------ */

  // Troca texto e cor do badge conforme o novo status
  function atualizarBadge(status) {
    badge.setAttribute("data-status", status);
    badge.textContent = STATUS_PERMITIDOS[status];
    badge.className = "detalhes__badge detalhes__badge--" + status + " badge rounded-pill px-3 py-2";
  }

  // Adiciona a atualização no topo do histórico
  function registrarNoHistorico(status, horas, data, comentario) {
    var vazio = listaHistorico.querySelector(".detalhes__historico-vazio");
    if (vazio) vazio.remove();

    var item = document.createElement("li");
    item.className = "detalhes__historico-item";

    var cabecalho = document.createElement("strong");
    cabecalho.textContent = formatarData(data) + " · " + STATUS_PERMITIDOS[status] + " · " + horas.toString().replace(".", ",") + " h";

    var texto = document.createElement("p");
    texto.className = "mb-0";
    texto.textContent = comentario; // textContent evita injeção de HTML

    item.appendChild(cabecalho);
    item.appendChild(texto);
    listaHistorico.prepend(item);
  }

  /* ------------------------------------------------------------
     Eventos
     ------------------------------------------------------------ */

  // Envio: valida tudo e bloqueia enquanto houver erro
  form.addEventListener("submit", function (evento) {
    evento.preventDefault(); // ainda não há backend; tratamos tudo no cliente

    // Executa todas as validações (sem parar na primeira) para mostrar todos os erros
    var resultados = [validarStatus(), validarHoras(), validarData(), validarComentario()];
    var tudoValido = resultados.every(Boolean);

    msgSucesso.hidden = true;
    msgErro.hidden = tudoValido;

    if (!tudoValido) {
      // Leva o foco ao primeiro campo com erro
      form.querySelector(".campo--invalido").focus();
      return;
    }

    var status = campoStatus.value;
    var horas = parseFloat(campoHoras.value.trim().replace(",", "."));
    atualizarBadge(status);
    registrarNoHistorico(status, horas, campoData.value, campoComentario.value.trim());

    textoSucesso.textContent = "Atualização registrada: " + STATUS_PERMITIDOS[status] + ", " + campoHoras.value.trim() + " h.";
    msgSucesso.hidden = false;
    form.reset();
    prepararFormulario();
  });

  // Revalida cada campo quando o usuário sai dele (feedback imediato)
  campoStatus.addEventListener("change", validarStatus);
  campoHoras.addEventListener("blur", validarHoras);
  campoData.addEventListener("blur", validarData);
  campoComentario.addEventListener("blur", validarComentario);

  // Contador de caracteres do comentário
  campoComentario.addEventListener("input", function () {
    contador.textContent = campoComentario.value.trim().length + "/" + COMENTARIO_MAX + " caracteres (mínimo " + COMENTARIO_MIN + ")";
  });

  // Limpar: remove também as mensagens de erro
  form.addEventListener("reset", function () {
    setTimeout(function () {
      [campoStatus, campoHoras, campoData, campoComentario].forEach(function (c) { definirErro(c, ""); });
      msgErro.hidden = true;
      prepararFormulario();
    }, 0);
  });

  // Estado inicial: data de hoje, limites do calendário e contador zerado
  function prepararFormulario() {
    campoData.min = dataAbertura;
    campoData.max = hojeISO();
    campoData.value = hojeISO();
    contador.textContent = "0/" + COMENTARIO_MAX + " caracteres (mínimo " + COMENTARIO_MIN + ")";
  }

  // Botões do rodapé
  document.getElementById("botao-voltar").addEventListener("click", function () {
    window.location.href = "listagem-demandas.html";
  });

  document.getElementById("botao-editar").addEventListener("click", function () {
    window.location.href = "cadastro.html";
  });

  // "Marcar como Concluída" pré-seleciona o status e pede o comentário de conclusão
  document.getElementById("botao-concluir").addEventListener("click", function () {
    campoStatus.value = "concluida";
    validarStatus();
    campoComentario.focus();
    campoComentario.scrollIntoView({ behavior: "smooth", block: "center" });
  });

  prepararFormulario();
})();
