// Autor exclusivo: Breno Rogeri Miquelino.

document.addEventListener("DOMContentLoaded", function () {
  const formulario = document.getElementById("form-edicao");
  const camposEdicao = document.getElementById("campos-edicao");
  const responsavel = document.getElementById("responsavelId");
  const prioridade = document.getElementById("prioridade");
  const prazo = document.getElementById("prazoFinalizacao");
  const botaoSalvar = document.getElementById("botao-salvar");
  const mensagemErro = document.getElementById("msg-erro");
  const textoErro = document.getElementById("texto-erro");
  const mensagemPermissao = document.getElementById("msg-permissao");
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

  async function carregarDados() {
    // O backend também aplica exigirPerfil; este bloqueio evita oferecer edição na interface.
    const usuario = window.DevTrack && window.DevTrack.sessao
      ? window.DevTrack.sessao.usuario()
      : null;
    const perfilPermitido = usuario && ["Administrador", "Líder de Projeto"].includes(usuario.perfil);

    if (!perfilPermitido) {
      identificacao.textContent = "Edição indisponível para o seu perfil";
      mensagemPermissao.hidden = false;
      camposEdicao.disabled = true;
      botaoSalvar.disabled = true;
      return;
    }

    if (!Number.isSafeInteger(idDemanda) || idDemanda <= 0) {
      mostrarErro("Informe um ID de demanda válido na URL, por exemplo: editar-demanda.html?id=1.");
      identificacao.textContent = "Demanda não identificada";
      return;
    }

    try {
      // DevTrack.api envia o token guardado pela sessão e trata erros HTTP.
      const resultados = await Promise.all([
        DevTrack.api(`/demandas/${idDemanda}`),
        DevTrack.api("/usuarios")
      ]);
      const dadosDemanda = resultados[0];
      const dadosUsuarios = resultados[1];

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
      mostrarErro(erro.mensagem || "Não foi possível carregar os dados. Verifique a sessão e a conexão com a API.");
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
    botaoSalvar.textContent = "Salvando...";

    try {
      // A API registra o usuário da sessão no histórico dos campos alterados.
      await DevTrack.api(`/demandas/${idDemanda}`, {
        metodo: "PUT",
        corpo: {
          responsavelId: responsavel.value === "" ? null : Number(responsavel.value),
          prioridade: prioridade.value,
          prazoFinalizacao: prazo.value || null
        }
      });
      document.getElementById("texto-sucesso").textContent = "Alterações salvas com sucesso!";
      mensagemSucesso.hidden = false;
      mensagemErro.hidden = true;
    } catch (erro) {
      mostrarErro(erro.mensagem || "Não foi possível salvar. Verifique os dados informados e tente novamente.");
    } finally {
      botaoSalvar.disabled = false;
      botaoSalvar.textContent = "Salvar alterações";
    }
  });

  carregarDados();
});