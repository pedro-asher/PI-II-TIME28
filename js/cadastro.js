// Autor: Breno Rogeri Miquelino.

// Aguarda o carregamento do documento antes de acessar o formulário.
document.addEventListener("DOMContentLoaded", function () {
  const formulario = document.querySelector(".cadastro__formulario");

  if (!formulario) {
    return;
  }

  formulario.addEventListener("submit", function (evento) {
    const titulo = document.getElementById("titulo");
    const descricao = document.getElementById("descricao");
    const tipo = document.getElementById("tipo");
    const prioridade = document.getElementById("prioridade");
    const prazo = document.getElementById("prazo");

    const camposInvalidos = [
      titulo.value.trim() === "",
      descricao.value.trim() === "",
      tipo.value === "",
      prioridade.value === "",
      prazo.value === "" || Number.isNaN(Date.parse(prazo.value))
    ];

    if (camposInvalidos.includes(true)) {
      evento.preventDefault();
      alert("Preencha corretamente todos os campos obrigatórios antes de enviar.");
    }
  });
});
