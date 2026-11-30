// Autor: Pedro Asher Cavalheri e Silva
// Arquivo: js/listagem-demandas.js | Projeto: DevTrack | PI-II-TIME28
// Tela de Listagem de Demandas.
//   Reunião 3: validação do campo de busca (mínimo de 3 caracteres).
//   Reunião 5: a tela busca as demandas na API (GET /demandas), com
//   filtros, busca e ordenação, e leva aos detalhes de cada demanda.
//   As chamadas usam DevTrack.api(), do js/sessao.js (Aluno 1): ele já
//   envia o token e transforma os erros da API em uma mensagem pronta.

// ------------------------------------------------------------------
// 1) ELEMENTOS DA PÁGINA
// Guardados em variáveis para não procurar toda vez.
// ------------------------------------------------------------------
const campoBusca = document.getElementById("busca");
const mensagemErro = document.getElementById("erro-busca");
const seletorStatus = document.getElementById("status");
const seletorPrioridade = document.getElementById("prioridade");
const seletorTipo = document.getElementById("tipo");
const seletorProjeto = document.getElementById("projeto");
const seletorResponsavel = document.getElementById("responsavel");
const seletorOrdenar = document.getElementById("ordenar");
const botaoFiltrar = document.getElementById("botao-filtrar");
const botaoLimpar = document.getElementById("botao-limpar");
const mensagemApi = document.getElementById("mensagem-api");
const corpoTabela = document.getElementById("corpo-tabela");

// Classe CSS de cada etiqueta colorida (as mesmas da Reunião 2).
// Ex.: a prioridade "Crítica" usa a classe "critica".
const CLASSE_PRIORIDADE = {
  "Crítica": "critica",
  "Alta": "alta",
  "Média": "media",
  "Baixa": "baixa"
};
const CLASSE_STATUS = {
  "Aberta": "aberta",
  "Em andamento": "andamento",
  "Em revisão": "revisao",
  "Concluída": "concluida",
  "Cancelada": "cancelada"
};

// ------------------------------------------------------------------
// 2) VALIDAÇÃO DA BUSCA (Reunião 3, ajustada na Reunião 5)
// Busca vazia agora é permitida: o usuário pode filtrar só por status,
// prioridade etc. Se ele digitar algo, continua valendo o mínimo de 3.
// ------------------------------------------------------------------
function buscaValida() {
  const texto = campoBusca.value.trim();

  if (texto.length > 0 && texto.length < 3) {
    mensagemErro.textContent = "A busca precisa ter pelo menos 3 caracteres.";
    return false; // false = não pode buscar
  }

  mensagemErro.textContent = "";
  return true;
}

// ------------------------------------------------------------------
// 3) MONTAR O ENDEREÇO DA API COM OS FILTROS ESCOLHIDOS
// Exemplo de resultado: /demandas?status=Aberta&ordenarPor=prioridade
// ------------------------------------------------------------------
function adicionarFiltro(lista, nome, valor) {
  // Valor vazio = "Todos": não manda esse filtro para a API
  if (valor !== "") {
    // encodeURIComponent troca espaços e acentos por códigos seguros
    // para URL. Ex.: "Em andamento" vira "Em%20andamento"
    lista.push(nome + "=" + encodeURIComponent(valor));
  }
}

function montarEndereco() {
  const filtros = [];
  adicionarFiltro(filtros, "busca", campoBusca.value.trim());
  adicionarFiltro(filtros, "status", seletorStatus.value);
  adicionarFiltro(filtros, "prioridade", seletorPrioridade.value);
  adicionarFiltro(filtros, "tipo", seletorTipo.value);
  adicionarFiltro(filtros, "projeto", seletorProjeto.value);
  adicionarFiltro(filtros, "responsavel", seletorResponsavel.value);
  adicionarFiltro(filtros, "ordenarPor", seletorOrdenar.value);

  if (filtros.length === 0) {
    return "/demandas";
  }
  // join("&") junta os filtros com & entre eles
  return "/demandas?" + filtros.join("&");
}

// ------------------------------------------------------------------
// 4) FUNÇÕES QUE CRIAM AS PARTES DA TABELA
// Uso textContent (e não innerHTML) para escrever os dados: assim, se
// alguém cadastrar um título com código HTML, ele aparece como texto
// e não é executado na tela (proteção contra ataque XSS).
// ------------------------------------------------------------------

// "2026-09-01T10:00:00.000Z" ou "2026-10-22"  ->  "01/09/2026"
function formatarData(texto) {
  const partes = texto.slice(0, 10).split("-"); // ["2026", "09", "01"]
  return partes[2] + "/" + partes[1] + "/" + partes[0];
}

function criarCelula(texto) {
  const celula = document.createElement("td");
  celula.textContent = texto;
  return celula;
}

// Célula com a etiqueta colorida (prioridade ou status)
function criarCelulaEtiqueta(texto, classe) {
  const celula = document.createElement("td");
  const etiqueta = document.createElement("span");
  etiqueta.className = "tag " + classe;
  etiqueta.textContent = texto;
  celula.appendChild(etiqueta);
  return celula;
}

// Link "Ver": abre a tela de Detalhes (Aluno 5) com o id da demanda na URL
function criarCelulaVer(id) {
  const celula = document.createElement("td");
  const link = document.createElement("a");
  link.href = "detalhes.html?id=" + id;
  link.textContent = "Ver";
  celula.appendChild(link);
  return celula;
}

// Uma linha só, ocupando as 9 colunas, para avisos ("Carregando...", etc.)
function mostrarAviso(texto) {
  corpoTabela.textContent = ""; // apaga o que estava na tabela
  const linha = document.createElement("tr");
  const celula = criarCelula(texto);
  celula.colSpan = 9;
  linha.appendChild(celula);
  corpoTabela.appendChild(linha);
}

// ------------------------------------------------------------------
// 5) PREENCHER A TABELA COM AS DEMANDAS QUE VIERAM DA API
// ------------------------------------------------------------------
function preencherTabela(demandas) {
  if (demandas.length === 0) {
    mostrarAviso("Nenhuma demanda encontrada com esses filtros.");
    return;
  }

  corpoTabela.textContent = ""; // apaga as linhas antigas

  // forEach repete o bloco abaixo para cada demanda da lista
  demandas.forEach(function (demanda) {
    const linha = document.createElement("tr");

    linha.appendChild(criarCelula(demanda.titulo));
    linha.appendChild(criarCelula(demanda.tipo));
    linha.appendChild(criarCelulaEtiqueta(demanda.prioridade, CLASSE_PRIORIDADE[demanda.prioridade]));
    linha.appendChild(criarCelulaEtiqueta(demanda.status, CLASSE_STATUS[demanda.status]));
    linha.appendChild(criarCelula(demanda.projeto));
    // || "Não atribuído": se o responsável vier null, mostra esse texto
    linha.appendChild(criarCelula(demanda.responsavel || "Não atribuído"));
    linha.appendChild(criarCelula(formatarData(demanda.dataCriacao)));
    // Prazo é opcional: se não tiver, mostra "Sem prazo"
    if (demanda.prazoFinalizacao) {
      linha.appendChild(criarCelula(formatarData(demanda.prazoFinalizacao)));
    } else {
      linha.appendChild(criarCelula("Sem prazo"));
    }
    linha.appendChild(criarCelulaVer(demanda.id));

    corpoTabela.appendChild(linha);
  });
}

// ------------------------------------------------------------------
// 6) BUSCAR AS DEMANDAS NA API
// .then  = quando a resposta chegar com sucesso
// .catch = se der erro (API recusou, servidor fora do ar...)
// ------------------------------------------------------------------
function carregarDemandas() {
  mensagemApi.textContent = "";
  mostrarAviso("Carregando demandas...");

  DevTrack.api(montarEndereco())
    .then(function (dados) {
      // dados = { total: 10, demandas: [ ... ] }
      preencherTabela(dados.demandas);
    })
    .catch(function (erro) {
      // erro.mensagem já vem pronta (ex.: "Prioridade inválida")
      mostrarAviso("Não foi possível carregar as demandas.");
      mensagemApi.textContent = erro.mensagem;
    });
}

// ------------------------------------------------------------------
// 7) CARREGAR AS OPÇÕES DE PROJETO E RESPONSÁVEL DA API
// O value de cada opção é o id, que é o que a rota GET /demandas
// espera em ?projeto= e ?responsavel=
// ------------------------------------------------------------------
function adicionarOpcao(seletor, valor, texto) {
  const opcao = document.createElement("option");
  opcao.value = valor;
  opcao.textContent = texto;
  seletor.appendChild(opcao);
}

function carregarOpcoes() {
  // GET /projetos (Aluno 4) devolve uma lista: [ { id, nome }, ... ]
  DevTrack.api("/projetos")
    .then(function (projetos) {
      projetos.forEach(function (projeto) {
        adicionarOpcao(seletorProjeto, projeto.id, projeto.nome);
      });
    })
    .catch(function (erro) {
      mensagemApi.textContent = erro.mensagem;
    });

  // GET /usuarios (Aluno 1) devolve { total, usuarios: [ { id, nome, ... } ] }
  DevTrack.api("/usuarios")
    .then(function (dados) {
      dados.usuarios.forEach(function (usuario) {
        adicionarOpcao(seletorResponsavel, usuario.id, usuario.nome);
      });
    })
    .catch(function (erro) {
      mensagemApi.textContent = erro.mensagem;
    });
}

// ------------------------------------------------------------------
// 8) BOTÕES
// ------------------------------------------------------------------
botaoFiltrar.addEventListener("click", function () {
  if (!buscaValida()) {
    return; // busca curta demais: não chama a API
  }
  carregarDemandas();
});

botaoLimpar.addEventListener("click", function () {
  campoBusca.value = "";
  seletorStatus.value = "";
  seletorPrioridade.value = "";
  seletorTipo.value = "";
  seletorProjeto.value = "";
  seletorResponsavel.value = "";
  seletorOrdenar.value = "prioridade";
  mensagemErro.textContent = "";
  carregarDemandas();
});

// ------------------------------------------------------------------
// 9) AO ABRIR A TELA: carrega os filtros e todas as demandas
// ------------------------------------------------------------------
carregarOpcoes();
carregarDemandas();

// ----------------------------------------------------------------------
// 10) BOTÃO "NOVA DEMANDA": abre a tela de cadastro (cadastro.html)
// ----------------------------------------------------------------------
// O Membro da Equipe não pode criar demandas (Documento de Visão, item 2.1.3),
// então o botão fica escondido para esse perfil. A API também recusa (403).
const botaoNovaDemanda = document.getElementById("botao-nova-demanda");
const usuarioDaSessao = DevTrack.sessao.usuario();

if (usuarioDaSessao && usuarioDaSessao.perfil === "Membro da Equipe") {
  botaoNovaDemanda.style.display = "none";
}

botaoNovaDemanda.addEventListener("click", function () {
  window.location.href = "cadastro.html";
});