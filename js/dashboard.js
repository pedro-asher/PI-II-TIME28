// Autor: Bruno Duarte Locatelli
// Tela de Dashboard: busca os indicadores no GET /dashboard e preenche a tela.
// Também valida o filtro de período (De / Até).
//
// A chamada à API usa DevTrack.api(), do js/sessao.js (Thiago), que já está
// carregado no <head>: ele envia o token do login e transforma respostas de
// erro em um objeto com erro.mensagem, pronto para mostrar ao usuário.

/* ==========================================================================
   1) ELEMENTOS DA PÁGINA
   ========================================================================== */

const campoDe = document.getElementById("periodo-de");
const campoAte = document.getElementById("periodo-ate");
const mensagemErro = document.getElementById("erro-periodo");
const botaoFiltrar = document.getElementById("botao-filtrar-periodo");

const avisoCarregamento = document.getElementById("dashboard-aviso");
const textoAtualizado = document.getElementById("dashboard-atualizado");

// Evita disparar várias requisições ao mesmo tempo (ex.: cliques repetidos).
let carregando = false;

/* ==========================================================================
   2) FUNÇÕES DE APOIO
   ========================================================================== */

// Classe CSS de cada status/prioridade (as cores já existem em dashboard.css).
const CLASSE_POR_VALOR = {
  "Aberta": "aberta",
  "Em andamento": "andamento",
  "Em revisão": "revisao",
  "Concluída": "concluida",
  "Cancelada": "cancelada",
  "Crítica": "critica",
  "Alta": "alta",
  "Média": "media",
  "Baixa": "baixa"
};

// Mostra uma mensagem no aviso do topo (normal ou de erro).
function mostrarAviso(texto, ehErro) {
  if (!avisoCarregamento) return;
  avisoCarregamento.textContent = texto;
  avisoCarregamento.classList.toggle("dashboard__aviso--erro", Boolean(ehErro));
}

// "2026-09-05" ou "2026-09-05T00:00:00.000Z" -> "05/09/2026"
// Se a data vier vazia ou em outro formato, devolve "sem data".
function formatarData(textoData) {
  if (typeof textoData !== "string" || textoData.length < 10) return "sem data";
  const [ano, mes, dia] = textoData.slice(0, 10).split("-");
  if (!ano || !mes || !dia) return "sem data";
  return dia + "/" + mes + "/" + ano;
}

// Garante que o valor é um número (senão usa 0).
function numero(valor) {
  const n = Number(valor);
  return Number.isFinite(n) ? n : 0;
}

// Coloca um número dentro do elemento com o id informado.
function preencherNumero(id, valor) {
  const elemento = document.getElementById(id);
  if (elemento) elemento.textContent = numero(valor);
}

/**
 * Desenha um gráfico de barras dentro do cartão com o id informado.
 * contagens: objeto como { "Aberta": 5, "Em andamento": 4, ... } (vem da API)
 * total: total de demandas, para calcular a largura de cada barra
 */
function desenharGrafico(idCartao, titulo, contagens, total) {
  const cartao = document.getElementById(idCartao);
  if (!cartao) return;
  const corpo = cartao.querySelector(".grafico__corpo");
  if (!corpo) return;
  corpo.innerHTML = ""; // apaga as barras antigas

  const descricao = [];
  const entradas = Object.entries(contagens || {});

  if (entradas.length === 0) {
    corpo.textContent = "Sem dados.";
    cartao.setAttribute("aria-label", titulo + ": sem dados");
    return;
  }

  // Object.entries transforma { Aberta: 5 } em [["Aberta", 5]]
  for (const [rotulo, valor] of entradas) {
    const quantidade = numero(valor);
    const porcentagem = total > 0 ? Math.min((quantidade / total) * 100, 100) : 0;

    const linha = document.createElement("div");
    linha.className = "grafico__linha";

    const spanRotulo = document.createElement("span");
    spanRotulo.className = "grafico__rotulo";
    spanRotulo.textContent = rotulo;

    const barra = document.createElement("div");
    barra.className = "barra";
    const preenchimento = document.createElement("div");
    preenchimento.className = "barra__preenchimento " + (CLASSE_POR_VALOR[rotulo] || "neutra");
    preenchimento.style.width = porcentagem.toFixed(1) + "%";
    barra.appendChild(preenchimento);

    const spanValor = document.createElement("span");
    spanValor.className = "grafico__valor";
    spanValor.textContent = quantidade;

    linha.append(spanRotulo, barra, spanValor);
    corpo.appendChild(linha);

    descricao.push(rotulo + " " + quantidade);
  }

  // Texto lido por leitores de tela (acessibilidade).
  cartao.setAttribute("aria-label",
    titulo + ": " + descricao.join(", ") + ", de um total de " + total);
}

// Cria uma <span class="tag ..."> para status ou prioridade.
function criarTag(texto) {
  const tag = document.createElement("span");
  tag.className = "tag " + (CLASSE_POR_VALOR[texto] || "");
  tag.textContent = texto || "—";
  return tag;
}

/**
 * Lista "Próximos prazos": primeiro as atrasadas, depois as que vencem
 * nos próximos dias. A API já devolve cada lista ordenada pelo prazo.
 */
function desenharPrazos(atrasadas, proximas) {
  const lista = document.getElementById("lista-prazos");
  if (!lista) return;
  lista.innerHTML = "";

  const todas = (Array.isArray(atrasadas) ? atrasadas : [])
    .concat(Array.isArray(proximas) ? proximas : []);

  if (todas.length === 0) {
    const vazio = document.createElement("li");
    vazio.className = "prazo-item";
    vazio.textContent = "Nenhuma demanda atrasada ou com prazo próximo.";
    lista.appendChild(vazio);
    return;
  }

  for (const demanda of todas) {
    if (!demanda) continue;
    const atrasada = numero(demanda.diasParaPrazo) < 0;

    const item = document.createElement("li");
    item.className = atrasada ? "prazo-item prazo-item--atrasada" : "prazo-item";

    // Título (link para os detalhes) + projeto e responsável
    const blocoTitulo = document.createElement("div");
    blocoTitulo.className = "prazo-item__titulo";

    const link = document.createElement("a");
    link.href = "detalhes.html?id=" + encodeURIComponent(demanda.id ?? "");
    link.textContent = demanda.titulo || "(sem título)";

    const meta = document.createElement("span");
    meta.className = "prazo-item__meta";
    meta.textContent = (demanda.projeto || "Sem projeto") + " • " + (demanda.responsavel || "Não atribuído");

    blocoTitulo.append(link, meta);

    // Tags de prioridade e status
    const tags = document.createElement("div");
    tags.className = "prazo-item__tags";
    tags.append(criarTag(demanda.prioridade), criarTag(demanda.status));

    // Data do prazo
    const prazo = document.createElement("span");
    prazo.className = "prazo-item__prazo";
    prazo.textContent = (atrasada ? "Venceu em " : "Prazo em ") + formatarData(demanda.prazoFinalizacao);

    item.append(blocoTitulo, tags, prazo);
    lista.appendChild(item);
  }
}

/* ==========================================================================
   3) BUSCAR OS DADOS NA API E PREENCHER A TELA
   ========================================================================== */

function carregarDashboard() {
  if (carregando) return;

  if (typeof DevTrack === "undefined" || typeof DevTrack.api !== "function") {
    mostrarAviso("Não foi possível carregar a sessão (sessao.js).", true);
    return;
  }

  carregando = true;
  mostrarAviso("Carregando indicadores...", false);

  DevTrack.api("/dashboard")
    .then(function (dados) {
      dados = dados || {};
      const porStatus = dados.porStatus || {};
      const atrasadas = dados.atrasadas || {};
      const proximas = dados.proximasDoPrazo || {};
      const total = numero(dados.total);

      // Cards de indicadores (KPIs)
      preencherNumero("kpi-total", total);
      preencherNumero("kpi-abertas", porStatus["Aberta"]);
      preencherNumero("kpi-andamento", porStatus["Em andamento"]);
      preencherNumero("kpi-atrasadas", atrasadas.total);
      preencherNumero("kpi-concluidas", porStatus["Concluída"]);

      // Gráficos
      desenharGrafico("grafico-status", "Demandas por status", porStatus, total);
      desenharGrafico("grafico-prioridade", "Demandas por prioridade", dados.porPrioridade, total);
      desenharGrafico("grafico-tipo", "Demandas por tipo", dados.porTipo, total);

      // Lista de prazos
      desenharPrazos(atrasadas.demandas, proximas.demandas);
      const dias = dados.criterios && dados.criterios.proximasDoPrazoDias;
      const spanDias = document.getElementById("prazos-dias");
      if (spanDias && dias != null) spanDias.textContent = dias;

      // Data/hora em que a API montou os números
      if (textoAtualizado) {
        const data = new Date(dados.geradoEm);
        textoAtualizado.textContent = isNaN(data)
          ? ""
          : "Atualizado em " + data.toLocaleString("pt-BR");
      }

      mostrarAviso("", false);
    })
    .catch(function (erro) {
      // erro.mensagem vem pronto do sessao.js (ex.: servidor fora do ar)
      const texto = (erro && (erro.mensagem || erro.message)) || "Erro ao carregar o dashboard.";
      mostrarAviso(texto, true);
    })
    .finally(function () {
      carregando = false;
    });
}

// Assim que a tela abre, busca os números.
carregarDashboard();

/* ==========================================================================
   4) FILTRO DE PERÍODO (validações)
   ========================================================================== */

if (botaoFiltrar && campoDe && campoAte && mensagemErro) {
  botaoFiltrar.addEventListener("click", function () {
    const dataDe = campoDe.value;
    const dataAte = campoAte.value;

    // Caso 1: os dois campos são obrigatórios
    if (dataDe === "" || dataAte === "") {
      mensagemErro.textContent = "Preencha as duas datas para filtrar o período.";
      return;
    }

    // Caso 2: a data final não pode ser anterior à data inicial
    if (new Date(dataAte) < new Date(dataDe)) {
      mensagemErro.textContent = "A data final não pode ser anterior à data inicial.";
      return;
    }

    // Caso 3: não faz sentido filtrar um período que ainda vai começar
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    if (new Date(dataDe + "T00:00:00") > hoje) {
      mensagemErro.textContent = "A data inicial não pode estar no futuro.";
      return;
    }

    mensagemErro.textContent = "";

    // O GET /dashboard ainda não aceita período (só ?dias=). Por enquanto o
    // filtro valida e recarrega os números; quando a API aceitar ?de= e ?ate=,
    // basta passar as datas na chamada de carregarDashboard().
    carregarDashboard();
  });
}
