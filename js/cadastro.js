// Autor: Breno Rogeri Miquelino.

// Aguarda o carregamento do documento antes de acessar o formulário.
document.addEventListener("DOMContentLoaded", function () {
  const formulario = document.querySelector(".cadastro__formulario");

  if (!formulario) {
    return;
  }

  const campos = [
    {
      elemento: document.getElementById("titulo"),
      erro: document.getElementById("erro-titulo")
    },
    {
      elemento: document.getElementById("descricao"),
      erro: document.getElementById("erro-descricao")
    },
    {
      elemento: document.getElementById("tipo"),
      erro: document.getElementById("erro-tipo")
    },
    {
      elemento: document.getElementById("prioridade"),
      erro: document.getElementById("erro-prioridade")
    },
    {
      elemento: document.getElementById("prazo"),
      erro: document.getElementById("erro-prazo")
    }
  ];

  function limparErros() {
    campos.forEach(function (campo) {
      campo.elemento.classList.remove("campo--invalido");
      campo.elemento.removeAttribute("aria-invalid");
      campo.erro.textContent = "";
    });
  }

  formulario.addEventListener("submit", function (evento) {
    const titulo = campos[0].elemento;
    const descricao = campos[1].elemento;
    const tipo = campos[2].elemento;
    const prioridade = campos[3].elemento;
    const prazo = campos[4].elemento;

    const dataAtual = new Date();
    const dataHoje = `${dataAtual.getFullYear()}-${String(dataAtual.getMonth() + 1).padStart(2, "0")}-${String(dataAtual.getDate()).padStart(2, "0")}`;
    const mensagens = [
      titulo.value.trim() === "" ? "Preencha este campo." : titulo.value.trim().length < 5 ? "Título muito curto." : "",
      descricao.value.trim() === "" ? "Preencha este campo." : "",
      tipo.value === "" ? "Selecione uma opção." : "",
      prioridade.value === "" ? "Selecione uma opção." : "",
      prazo.value === "" || Number.isNaN(Date.parse(prazo.value)) ? "Data inválida." : prazo.value < dataHoje ? "A data não pode ser anterior a hoje." : ""
    ];

    limparErros();

    mensagens.forEach(function (mensagem, indice) {
      if (mensagem !== "") {
        campos[indice].elemento.classList.add("campo--invalido");
        campos[indice].elemento.setAttribute("aria-invalid", "true");
        campos[indice].erro.textContent = mensagem;
      }
    });

    if (mensagens.some(function (mensagem) { return mensagem !== ""; })) {
      evento.preventDefault();
      campos.find(function (campo, indice) { return mensagens[indice] !== ""; }).elemento.focus();
    }
  });

  formulario.addEventListener("reset", limparErros);
});
