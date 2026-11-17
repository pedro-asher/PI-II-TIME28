// Autor exclusivo: Breno Rogeri Miquelino.

// URL absoluta da API, necessária quando esta página é servida pelo Live Server.
const API_BASE_URL = "http://localhost:3000";

document.addEventListener("DOMContentLoaded", function () {
  const formulario = document.getElementById("form-edicao");
  const camposEdicao = document.getElementById("campos-edicao");
  const responsavel = document.getElementById("responsavelId");
  const prioridade = document.getElementById("prioridade");
  const prazo = document.getElementById("prazoFinalizacao");
  const botaoSalvar = document.getElementById("botao-salvar");
  const mensagemErro = document.getElementById("msg-erro");
  const textoErro = document.getElementById("texto-erro");
  const mensagemSucesso = document.getElementById("msg-sucesso");
  const identificacao = document.getElementById("identificacao-demanda");
  const idDemanda = Number(new URLSearchParams(window.location.search).get("id"));

  // Apresenta erros HTTP da API e também erros de ligação sem interromper a página.
  function mostrarErro(mensagem) {
    textoErro.textContent = mensagem;
    mensagemErro.hidden = false;
    mensagemSucesso.hidden = true;
  }

  function limparMensagens() {
    mensagemErro.hidden = true;
    mensagemSucesso.hidden = true;
    document.getElementById("erro-responsavel").textContent = "";
    document.getElementById("erro-prioridade").textContent = "";
    document.getElementById("erro-prazo").textContent = "";
  }

  // Lê uma resposta JSON com fallback para erros sem corpo JSON.
  async function lerResposta(resposta) {
    return resposta.json().catch(function () {
      return {};
    });
  }

  async function carregarDados() {
    if (!Number.isSafeInteger(idDemanda) || idDemanda <= 0) {
      mostrarErro("Informe um ID de demanda válido na URL, por exemplo: editar-demanda.html?id=1.");
      identificacao.textContent = "Demanda não identificada";
      return;
    }

    // Monta URLs absolutos para todos os pedidos desta demanda.
    const urlDemanda = `${API_BASE_URL}/demandas/${idDemanda}`;

    try {
      // Carrega a demanda e a lista de responsáveis em paralelo.
      const respostas = await Promise.all([
        fetch(urlDemanda, { mode: "cors", headers: { Accept: "application/json" } }),
        fetch(`${API_BASE_URL}/usuarios`, { mode: "cors", headers: { Accept: "application/json" } })
      ]);
      const dadosDemanda = await lerResposta(respostas[0]);
      const dadosUsuarios = await lerResposta(respostas[1]);

      if (respostas[0].status === 404) {
        mostrarErro("A demanda solicitada não foi encontrada.");
        identificacao.textContent = `Demanda #${idDemanda}`;
        return;
      }
      if (!respostas[0].ok || !respostas[1].ok) {
        mostrarErro(dadosDemanda.erro || dadosUsuarios.erro || "Não foi possível carregar os dados da edição.");
        return;
      }

      // Usa os IDs de usuário no formulário, mantendo o nome apenas como rótulo.
      (dadosUsuarios.usuarios || []).forEach(function (usuario) {
        const opcao = document.createElement("option");
        opcao.value = String(usuario.id);
        opcao.textContent = usuario.nome;
        responsavel.appendChild(opcao);
      });

      identificacao.textContent = `Demanda #${dadosDemanda.id} · ${dadosDemanda.titulo}`;
      responsavel.value = dadosDemanda.responsavelId === null ? "" : String(dadosDemanda.responsavelId);
      prioridade.value = dadosDemanda.prioridade;
      prazo.value = dadosDemanda.prazoFinalizacao ? dadosDemanda.prazoFinalizacao.slice(0, 10) : "";
      camposEdicao.disabled = false;
      botaoSalvar.disabled = false;
    } catch (erro) {
      mostrarErro("Não foi possível conectar à API. Verifique se o backend está em execução.");
    }
  }

  formulario.addEventListener("submit", async function (evento) {
    evento.preventDefault();
    limparMensagens();

    // Confere prioridade antes da requisição; o servidor repete a validação.
    if (!prioridade.value) {
      document.getElementById("erro-prioridade").textContent = "Selecione uma prioridade.";
      prioridade.focus();
      return;
    }

    botaoSalvar.disabled = true;
    botaoSalvar.textContent = "A guardar...";

    try {
      const resposta = await fetch(`${API_BASE_URL}/demandas/${idDemanda}`, {
        method: "PATCH",
        mode: "cors",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json"
        },
        // Todos os campos da edição são enviados; valores vazios removem responsável ou prazo.
        body: JSON.stringify({
          responsavelId: responsavel.value === "" ? null : Number(responsavel.value),
          prioridade: prioridade.value,
          prazoFinalizacao: prazo.value || null
        })
      });
      const resultado = await lerResposta(resposta);

      if (resposta.status === 200 || resposta.status === 201) {
        document.getElementById("texto-sucesso").textContent = "Alterações guardadas com sucesso.";
        mensagemSucesso.hidden = false;
        mensagemErro.hidden = true;
      } else if (resposta.status === 400) {
        mostrarErro(resultado.erro || "Os dados enviados são inválidos. Revise os campos e tente novamente.");
      } else if (resposta.status === 404) {
        mostrarErro("A demanda deixou de existir ou não foi encontrada.");
      } else {
        mostrarErro(resultado.erro || `A API respondeu com o código ${resposta.status}.`);
      }
    } catch (erro) {
      mostrarErro("Não foi possível guardar as alterações. Verifique a ligação com o servidor.");
    } finally {
      botaoSalvar.disabled = false;
      botaoSalvar.textContent = "Guardar alterações";
    }
  });

  carregarDados();
});