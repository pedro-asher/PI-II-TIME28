// Autor: Pedro Asher Cavalheri e Silva
// Validações da tela de Listagem de Demandas

// Guarda os três elementos da página em variáveis, para não
// precisar procurá-los toda vez que a função rodar
const campoBusca = document.getElementById("busca");
const mensagemErro = document.getElementById("erro-busca");
const botaoFiltrar = document.getElementById("botao-filtrar");

// addEventListener manda o navegador "ficar de olho": toda vez que
// o botão Filtrar for clicado, ele executa a função abaixo
botaoFiltrar.addEventListener("click", function () {

  // .value é o que o usuário digitou no campo
  // .trim() remove os espaços do começo e do fim, para que
  // digitar só espaços não conte como busca válida
  const texto = campoBusca.value.trim();

  // Caso 1: campo vazio
  if (texto.length === 0) {
    mensagemErro.textContent = "Digite algo para buscar.";
    return; // return interrompe a função aqui: a busca não acontece
  }

  // Caso 2: menos de 3 caracteres
  if (texto.length < 3) {
    mensagemErro.textContent = "A busca precisa ter pelo menos 3 caracteres.";
    return;
  }

  // Se chegou até aqui, a busca é válida: limpa a mensagem de erro
  mensagemErro.textContent = "";
});