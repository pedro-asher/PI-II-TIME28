// Autor: João Vitor Iha - PI-II-TIME 28
// Validações da tela de Detalhes da Demanda

// Pega os elementos da página
const form = document.getElementById("form-atualizacao");
const status = document.getElementById("status");
const horas = document.getElementById("horas");
const data = document.getElementById("data-apontamento");
const comentario = document.getElementById("comentario");
const msgErro = document.getElementById("msg-erro");
const msgSucesso = document.getElementById("msg-sucesso");
const badge = document.getElementById("badge-status");
const historico = document.getElementById("lista-historico");

// Status que o sistema aceita
const statusValidos = ["aberta", "em-andamento", "em-revisao", "concluida", "cancelada"];

// Data de abertura da demanda
const dataAbertura = "2026-09-05";

// Mostra a mensagem de erro embaixo do campo
function mostrarErro(idErro, mensagem) {
  document.getElementById(idErro).textContent = mensagem;
}

// Quando clicar em "Salvar atualização"
form.addEventListener("submit", function (evento) {
  // Não deixa a página recarregar
  evento.preventDefault();

  let valido = true;

  // Limpa os erros antigos
  mostrarErro("erro-status", "");
  mostrarErro("erro-horas", "");
  mostrarErro("erro-data", "");
  mostrarErro("erro-comentario", "");

  // Status: obrigatório e precisa ser um dos permitidos
  if (status.value === "") {
    mostrarErro("erro-status", "Selecione um status.");
    valido = false;
  } else if (!statusValidos.includes(status.value)) {
    mostrarErro("erro-status", "Status inválido.");
    valido = false;
  }

  // Horas: obrigatório, número entre 0,5 e 12
  const numeroHoras = Number(horas.value.replace(",", "."));
  if (horas.value === "") {
    mostrarErro("erro-horas", "Informe as horas.");
    valido = false;
  } else if (isNaN(numeroHoras)) {
    mostrarErro("erro-horas", "Digite apenas números.");
    valido = false;
  } else if (numeroHoras < 0.5 || numeroHoras > 12) {
    mostrarErro("erro-horas", "As horas devem ser entre 0,5 e 12.");
    valido = false;
  }

  // Data: obrigatória, não pode ser antes da abertura nem no futuro
  const hoje = new Date().toISOString().slice(0, 10);
  if (data.value === "") {
    mostrarErro("erro-data", "Informe a data.");
    valido = false;
  } else if (data.value < dataAbertura) {
    mostrarErro("erro-data", "A data não pode ser antes da abertura (05/09/2026).");
    valido = false;
  } else if (data.value > hoje) {
    mostrarErro("erro-data", "A data não pode ser no futuro.");
    valido = false;
  }

  // Comentário: obrigatório, entre 10 e 500 caracteres
  const texto = comentario.value.trim();
  if (texto === "") {
    mostrarErro("erro-comentario", "Escreva um comentário.");
    valido = false;
  } else if (texto.length < 10) {
    mostrarErro("erro-comentario", "O comentário precisa ter pelo menos 10 caracteres.");
    valido = false;
  } else if (texto.length > 500) {
    mostrarErro("erro-comentario", "O comentário pode ter no máximo 500 caracteres.");
    valido = false;
  }

  // Se tiver erro, mostra o aviso e para aqui
  if (!valido) {
    msgErro.hidden = false;
    msgSucesso.hidden = true;
    return;
  }

  // Tudo certo: atualiza o status no topo da página
  const nomeStatus = status.options[status.selectedIndex].text;
  badge.textContent = nomeStatus;
  badge.className = "detalhes__badge detalhes__badge--" + status.value + " badge rounded-pill px-3 py-2";

  // Adiciona a atualização no histórico
  const vazio = historico.querySelector(".detalhes__historico-vazio");
  if (vazio) {
    vazio.remove();
  }
  const item = document.createElement("li");
  item.className = "detalhes__historico-item";
  item.textContent = nomeStatus + " - " + horas.value + " h - " + texto;
  historico.appendChild(item);

  // Mostra a mensagem de sucesso e limpa o formulário
  msgErro.hidden = true;
  msgSucesso.hidden = false;
  form.reset();
});

// Botão "Voltar": vai para a listagem
document.getElementById("botao-voltar").addEventListener("click", function () {
  window.location.href = "listagem-demandas.html";
});

// Botão "Editar": vai para o cadastro
document.getElementById("botao-editar").addEventListener("click", function () {
  window.location.href = "cadastro.html";
});

// Botão "Marcar como Concluída": já escolhe o status Concluída
document.getElementById("botao-concluir").addEventListener("click", function () {
  status.value = "concluida";
  comentario.focus();
});
