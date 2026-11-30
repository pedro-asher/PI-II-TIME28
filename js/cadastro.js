// Autor: Breno Rogeri Miquelino.

// Aguarda o carregamento do documento antes de acessar o formulário.
document.addEventListener("DOMContentLoaded", function () {
  const formulario = document.querySelector(".cadastro__formulario");
  const campoProjeto = document.getElementById("projeto");
  const mensagemErroApi = document.getElementById("msg-erro");
  const textoErroApi = document.getElementById("texto-erro");
  const mensagemSucesso = document.getElementById("msg-sucesso");
  const botaoEnviar = formulario && formulario.querySelector('button[type="submit"]');

  const tiposApi = {
    tarefa: "Tarefa",
    defeito: "Defeito",
    melhoria: "Melhoria",
    documentacao: "Documentação"
  };
  const prioridadesApi = {
    critica: "Crítica",
    alta: "Alta",
    media: "Média",
    baixa: "Baixa"
  };

  if (!formulario) {
    return;
  }

  function mostrarErroApi(mensagem) {
    textoErroApi.textContent = mensagem;
    mensagemErroApi.hidden = false;
    mensagemSucesso.hidden = true;
  }

  function limparMensagensApi() {
    mensagemErroApi.hidden = true;
    mensagemSucesso.hidden = true;
  }

  // Carrega do servidor os projetos válidos antes de permitir o cadastro.
  campoProjeto.disabled = true;
  DevTrack.api("/projetos")
    .then(function (projetos) {
      campoProjeto.replaceChildren(new Option("— Selecione um projeto —", ""));
      projetos.forEach(function (projeto) {
        campoProjeto.add(new Option(projeto.nome, String(projeto.id)));
      });
      campoProjeto.disabled = false;
    })
    .catch(function (erro) {
      campoProjeto.replaceChildren(new Option("Projetos indisponíveis", ""));
      mostrarErroApi(erro.mensagem || "Não foi possível carregar os projetos.");
    });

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
    },
    {
      elemento: campoProjeto,
      erro: document.getElementById("erro-projeto")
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
    evento.preventDefault();
    limparMensagensApi();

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
      prazo.value === "" || Number.isNaN(Date.parse(prazo.value)) ? "Data inválida." : prazo.value < dataHoje ? "A data não pode ser anterior a hoje." : "",
      campoProjeto.value === "" ? "Selecione um projeto." : ""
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
      campos.find(function (campo, indice) { return mensagens[indice] !== ""; }).elemento.focus();
      return;
    }

    const dadosDemanda = {
      titulo: titulo.value.trim(),
      descricao: descricao.value.trim(),
      tipo: tiposApi[tipo.value],
      prioridade: prioridadesApi[prioridade.value],
      projetoId: Number(campoProjeto.value),
      prazo: prazo.value
    };

    botaoEnviar.disabled = true;
    DevTrack.api("/demandas", { metodo: "POST", corpo: dadosDemanda })
      .then(function () {
        window.location.assign("listagem-demandas.html");
      })
      .catch(function (erro) {
        // Erros 400, 403, 5xx e de rede ficam visíveis no formulário.
        mostrarErroApi(erro.mensagem || "Não foi possível criar a demanda.");
        botaoEnviar.disabled = false;
      });
  });

  formulario.addEventListener("reset", limparErros);
});
