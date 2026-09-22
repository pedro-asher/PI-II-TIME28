// Autor: Bruno Duarte Locatelli
// Validações da tela de Dashboard — filtro de período (De / Até)

// Guarda os elementos da página em variáveis, para não precisar
// procurá-los toda vez que a função rodar
const campoDe = document.getElementById("periodo-de");
const campoAte = document.getElementById("periodo-ate");
const mensagemErro = document.getElementById("erro-periodo");
const botaoFiltrar = document.getElementById("botao-filtrar-periodo");

// addEventListener manda o navegador "ficar de olho": toda vez que
// o botão Filtrar for clicado, ele executa a função abaixo
botaoFiltrar.addEventListener("click", function () {

  // .value é o que o usuário escolheu no campo de data
  const dataDe = campoDe.value;
  const dataAte = campoAte.value;

  // Caso 1: os dois campos são obrigatórios
  if (dataDe === "" || dataAte === "") {
    mensagemErro.textContent = "Preencha as duas datas para filtrar o período.";
    return; // return interrompe a função aqui: o filtro não acontece
  }

  // Caso 2: a data final não pode ser anterior à data inicial.
  // new Date() transforma o texto "AAAA-MM-DD" em uma data que
  // pode ser comparada com > e 
  if (new Date(dataAte) < new Date(dataDe)) {
    mensagemErro.textContent = "A data final não pode ser anterior à data inicial.";
    return;
  }

  // Caso 3: não faz sentido filtrar um período que ainda vai começar
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0); // zera a hora para comparar só o dia

  if (new Date(dataDe) > hoje) {
    mensagemErro.textContent = "A data inicial não pode estar no futuro.";
    return;
  }

  // Se chegou até aqui, o período é válido: limpa a mensagem de erro
  mensagemErro.textContent = "";

  // A partir daqui o dashboard ainda usa dados mock (fixos no HTML);
  // quando o backend estiver integrado, é aqui que entra a chamada
  // para recarregar os indicadores e gráficos filtrados pelo período.
});