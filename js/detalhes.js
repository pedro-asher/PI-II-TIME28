// Autor: João Vitor Iha - PI-II-TIME 28
// Tela de Detalhes da Demanda: validações (Reunião 3) e ligação com a API (Reunião 5)
// Alteração (Pedro Asher Cavalheri e Silva): botão Editar abre editar-demanda.html e o histórico mostra o nome do campo alterado e o nome do responsável.

// Pega os elementos da página
const form = document.getElementById("form-atualizacao");
const status = document.getElementById("status");
const horas = document.getElementById("horas");
const data = document.getElementById("data-apontamento");
const comentario = document.getElementById("comentario");
const msgErro = document.getElementById("msg-erro");
const textoErro = document.getElementById("texto-erro");
const msgSucesso = document.getElementById("msg-sucesso");
const textoSucesso = document.getElementById("texto-sucesso");
const badge = document.getElementById("badge-status");
const historico = document.getElementById("lista-historico");
const comentarios = document.getElementById("lista-comentarios");
const formComentario = document.getElementById("form-comentario");
const novoComentario = document.getElementById("novo-comentario");
const caixaCancelamento = document.getElementById("caixa-cancelamento");
const motivo = document.getElementById("motivo-cancelamento");

// Pega o id da demanda que veio na URL (detalhes.html?id=3)
const idDemanda = new URLSearchParams(window.location.search).get("id");

// Perfil de quem está logado (Reunião 1 / THIAGO - perfis e permissões).
// Isto só esconde botões: quem decide de verdade é a API (403 se tentar
// burlar a tela), ver backend/src/routes/status.routes.ts e detalhes.routes.ts.
const usuarioLogado = DevTrack.sessao.usuario() || {};
const perfilGerencial = usuarioLogado.perfil === "Administrador" || usuarioLogado.perfil === "Líder de Projeto";
const souMembroDaEquipe = usuarioLogado.perfil === "Membro da Equipe";

// Status que o sistema aceita. A chave é o value do select e o valor é o nome que a API usa
const nomesStatus = {
  "aberta": "Aberta",
  "em-andamento": "Em andamento",
  "em-revisao": "Em revisão",
  "concluida": "Concluída",
  "cancelada": "Cancelada"
};

// Para onde cada status pode ir (mesma regra da API, em status.routes.ts).
// Cancelar tem botão próprio, por isso não entra aqui
const proximosStatus = {
  "Aberta": ["Em andamento"],
  "Em andamento": ["Em revisão"],
  "Em revisão": ["Em andamento", "Concluída"],
  "Concluída": [],
  "Cancelada": []
};

// Data de abertura da demanda, preenchida quando a API responde
let dataAbertura = "";

// Mostra a mensagem de erro embaixo do campo
function mostrarErro(idErro, mensagem) {
  document.getElementById(idErro).textContent = mensagem;
}

// Procura a chave de um status pelo nome ("Em revisão" -> "em-revisao")
function chaveDoStatus(nome) {
  return Object.keys(nomesStatus).find(function (chave) {
    return nomesStatus[chave] === nome;
  });
}

// Devolve a data no formato AAAA-MM-DD no horário do computador
function dataLocal(valor) {
  const ano = valor.getFullYear();
  const mes = String(valor.getMonth() + 1).padStart(2, "0");
  const dia = String(valor.getDate()).padStart(2, "0");
  return ano + "-" + mes + "-" + dia;
}

// Deixa no seletor só os status para onde a demanda pode ir e devolve quantos sobraram.
// O Membro da Equipe só pode de Aberta para Em andamento e de Em andamento para Em revisão
function montarOpcoesDeStatus(statusAtual) {
  let permitidos = proximosStatus[statusAtual] || [];
  if (souMembroDaEquipe && statusAtual === "Em revisão") {
    permitidos = [];
  }

  Array.from(status.options).forEach(function (opcao) {
    // a opção "Selecione o status" fica sempre
    if (opcao.value === "") {
      return;
    }
    const pode = permitidos.includes(nomesStatus[opcao.value]);
    opcao.hidden = !pode;
    opcao.disabled = !pode;
  });

  // se só sobrou uma opção, já deixa ela escolhida
  status.value = permitidos.length === 1 ? chaveDoStatus(permitidos[0]) : "";
  return permitidos.length;
}

// Transforma "2026-10-22" em "22/10/2026"
function formatarData(texto) {
  if (!texto) {
    return "Sem prazo";
  }
  const partes = texto.slice(0, 10).split("-");
  return partes[2] + "/" + partes[1] + "/" + partes[0];
}

// Transforma a data e hora da API em "03/11/2026 14:30"
function formatarDataHora(texto) {
  const valor = new Date(texto);
  return valor.toLocaleDateString("pt-BR") + " " + valor.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

// Preenche a tela com os dados da demanda
function mostrarDemanda(demanda) {
  document.getElementById("id-demanda").textContent = "#" + demanda.id;
  document.getElementById("titulo-demanda").textContent = demanda.titulo;
  document.getElementById("det-projeto").textContent = demanda.projeto;
  document.getElementById("det-tipo").textContent = demanda.tipo;
  document.getElementById("det-responsavel").textContent = demanda.responsavel || "Sem responsável";
  document.getElementById("det-prioridade").textContent = demanda.prioridade;
  document.getElementById("data-abertura").textContent = formatarData(dataLocal(new Date(demanda.dataCriacao)));
  document.getElementById("det-prazo").textContent = formatarData(demanda.prazoFinalizacao);
  document.getElementById("det-descricao").textContent = demanda.descricao;

  dataAbertura = dataLocal(new Date(demanda.dataCriacao));

  const chave = chaveDoStatus(demanda.status);
  badge.textContent = demanda.status;
  badge.className = "detalhes__badge detalhes__badge--" + chave + " badge rounded-pill px-3 py-2";

  // Demanda encerrada não muda mais: esconde o formulário e os botões
  const encerrada = demanda.status === "Concluída" || demanda.status === "Cancelada";

  // Editar, concluir e cancelar são exclusivos de Administrador e Líder de
  // Projeto. O Membro da Equipe só atualiza o status de demandas atribuídas
  // a ele mesmo (regra do item 2.1.3 do Documento de Visão).
  const souResponsavel = souMembroDaEquipe && demanda.responsavelId === usuarioLogado.id;
  const podeAtualizarStatus = perfilGerencial || souResponsavel;

  // o seletor só mostra as mudanças que a API aceita a partir do status atual
  const totalOpcoes = montarOpcoesDeStatus(demanda.status);

  document.getElementById("bloco-formulario").hidden = encerrada || !podeAtualizarStatus || totalOpcoes === 0;
  document.getElementById("aviso-encerrada").hidden = !encerrada;
  document.getElementById("botao-editar").hidden = encerrada || !perfilGerencial;
  // só dá pra concluir a partir de Em revisão
  document.getElementById("botao-concluir").hidden = encerrada || !perfilGerencial || demanda.status !== "Em revisão";
  document.getElementById("botao-cancelar").hidden = encerrada || !perfilGerencial;
  // Só o Membro da Equipe registra comentários (regra confirmada pela
  // professora na Reunião 1).
  formComentario.hidden = !souMembroDaEquipe;
  if (encerrada) {
    caixaCancelamento.hidden = true;
  }
}

// Coloca um item (de comentário ou de histórico) numa lista da tela
function adicionarItem(lista, titulo, texto) {
  const item = document.createElement("li");
  item.className = "detalhes__historico-item";

  const strong = document.createElement("strong");
  strong.textContent = titulo;
  item.appendChild(strong);

  const span = document.createElement("span");
  span.textContent = texto;
  item.appendChild(span);

  lista.appendChild(item);
}

// Limpa a lista e deixa o aviso de vazio, que sai se tiver algum item
function limparLista(lista, textoVazio, total) {
  lista.textContent = "";
  if (total === 0) {
    const vazio = document.createElement("li");
    vazio.className = "detalhes__historico-vazio";
    vazio.textContent = textoVazio;
    lista.appendChild(vazio);
  }
}

// Nome do campo alterado, para o histórico: "prioridade" -> "Prioridade".
// Registro sem campo informado aparece como "Status".
function nomeDoCampo(campo) {
  const nomes = {
    status: "Status",
    prioridade: "Prioridade",
    responsavel: "Responsável", "responsável": "Responsável",
    responsavelId: "Responsável",
    responsavel_id: "Responsável",
    prazo: "Prazo",
    prazoFinalizacao: "Prazo",
    prazo_finalizacao: "Prazo"
  };
  if (!campo) {
    return "Status";
  }
  return nomes[campo] || campo;
}
// Nomes dos usuários por id, para o histórico mostrar "Lucas Ferreira" em vez de "4".
let nomesUsuarios = {};

function carregarNomesUsuarios() {
  return DevTrack.api("/usuarios").then(function (resposta) {
    (resposta.usuarios || []).forEach(function (usuario) {
      nomesUsuarios[usuario.id] = usuario.nome;
    });
  }).catch(function () {
    // Sem a lista, o histórico continua aparecendo com o id.
  });
}

// Valor mostrado no histórico: responsável vira nome; vazio vira "Sem responsável" ou "Sem prazo".
function valorDoHistorico(campo, valor) {
  const nome = nomeDoCampo(campo);
  if (valor === null || valor === undefined || valor === "" || valor === "null") {
    if (nome === "Responsável") return "Sem responsável";
    if (nome === "Prazo") return "Sem prazo";
    return "-";
  }
  if (nome === "Responsável" && nomesUsuarios[valor]) {
    return nomesUsuarios[valor];
  }
  return valor;
}
// Busca o histórico na API e mostra na tela
function carregarHistorico() {
  return carregarNomesUsuarios().then(function () { return DevTrack.api("/demandas/" + idDemanda + "/historico"); }).then(function (resposta) {
    limparLista(historico, "Nenhuma atualização registrada.", resposta.total);

    resposta.historico.forEach(function (registro) {
      let titulo = nomeDoCampo(registro.campo) + ": " + valorDoHistorico(registro.campo, registro.valorNovo);
      if (registro.valorAnterior !== registro.valorNovo) {
        titulo = nomeDoCampo(registro.campo) + ": " + valorDoHistorico(registro.campo, registro.valorAnterior) + " → " + valorDoHistorico(registro.campo, registro.valorNovo);
      }

      let texto = registro.comentario || "";
      if (registro.horas !== null) {
        const horasTexto = String(registro.horas).replace(".", ",");
        texto = horasTexto + " h em " + formatarData(registro.dataApontamento) + " - " + texto;
      }

      adicionarItem(historico, titulo + " (" + (registro.autor || "Usuário") + ", " + formatarDataHora(registro.dataHora) + ")", texto);
    });
  });
}

// Busca os comentários na API e mostra na tela
function carregarComentarios() {
  return DevTrack.api("/demandas/" + idDemanda + "/comentarios").then(function (resposta) {
    limparLista(comentarios, "Nenhum comentário ainda.", resposta.total);

    resposta.comentarios.forEach(function (item) {
      adicionarItem(comentarios, (item.autor || "Usuário") + ", " + formatarDataHora(item.dataHora), item.texto);
    });
  });
}

// Mostra um erro que impede de usar a tela (demanda não existe, servidor fora do ar...)
function mostrarErroDaPagina(mensagem) {
  document.getElementById("texto-erro-pagina").textContent = mensagem;
  document.getElementById("erro-pagina").hidden = false;
  document.getElementById("conteudo-demanda").hidden = true;
  document.getElementById("botao-editar").hidden = true;
  document.getElementById("botao-concluir").hidden = true;
  document.getElementById("botao-cancelar").hidden = true;
}

// Mostra o erro que a API devolveu ao salvar. Se ela disser o campo, coloca embaixo dele
function mostrarErroDaApi(erro) {
  const idsDosCampos = {
    status: "erro-status",
    horas: "erro-horas",
    data: "erro-data",
    comentario: "erro-comentario"
  };

  erro.campos.forEach(function (campo) {
    if (idsDosCampos[campo]) {
      mostrarErro(idsDosCampos[campo], erro.mensagem);
    }
  });

  textoErro.textContent = erro.mensagem;
  msgErro.hidden = false;
  msgSucesso.hidden = true;
}

// Mostra a mensagem de sucesso
function mostrarSucesso(mensagem) {
  textoSucesso.textContent = mensagem;
  msgSucesso.hidden = false;
  msgErro.hidden = true;
}

// Limpa os erros antigos do formulário
function limparErros() {
  mostrarErro("erro-status", "");
  mostrarErro("erro-horas", "");
  mostrarErro("erro-data", "");
  mostrarErro("erro-comentario", "");
}

// Quando clicar em "Salvar atualização"
form.addEventListener("submit", function (evento) {
  // Não deixa a página recarregar
  evento.preventDefault();

  let valido = true;

  limparErros();

  // Status: obrigatório e precisa ser um dos permitidos
  if (status.value === "") {
    mostrarErro("erro-status", "Selecione um status.");
    valido = false;
  } else if (!nomesStatus[status.value]) {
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
  const hoje = dataLocal(new Date());
  if (data.value === "") {
    mostrarErro("erro-data", "Informe a data.");
    valido = false;
  } else if (data.value < dataAbertura) {
    mostrarErro("erro-data", "A data não pode ser antes da abertura (" + formatarData(dataAbertura) + ").");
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
    textoErro.textContent = "Corrija os campos destacados antes de salvar.";
    msgErro.hidden = false;
    msgSucesso.hidden = true;
    return;
  }

  // Tudo certo: manda para a API
  const botaoSalvar = form.querySelector("button[type='submit']");
  botaoSalvar.disabled = true;

  DevTrack.api("/demandas/" + idDemanda + "/status", {
    metodo: "PATCH",
    corpo: {
      status: nomesStatus[status.value],
      horas: numeroHoras,
      data: data.value,
      comentario: texto
    }
  }).then(function (resposta) {
    form.reset();
    atualizarContador();
    mostrarDemanda(resposta.demanda);
    mostrarSucesso(resposta.mensagem);
    return carregarHistorico();
  }).catch(mostrarErroDaApi).finally(function () {
    botaoSalvar.disabled = false;
  });
});

// Botão "Limpar": limpa os erros, volta para o status atual e zera o contador
form.addEventListener("reset", function () {
  limparErros();
  msgErro.hidden = true;
  setTimeout(function () {
    montarOpcoesDeStatus(badge.textContent);
    atualizarContador();
  }, 0);
});

// Atualiza o contador de caracteres do comentário
function atualizarContador() {
  const total = comentario.value.length;
  document.getElementById("contador-comentario").textContent = total + "/500 caracteres (mínimo 10)";
}
comentario.addEventListener("input", atualizarContador);

// Quando clicar em "Comentar"
formComentario.addEventListener("submit", function (evento) {
  evento.preventDefault();
  mostrarErro("erro-novo-comentario", "");

  const texto = novoComentario.value.trim();
  if (texto === "") {
    mostrarErro("erro-novo-comentario", "Escreva o comentário.");
    return;
  }

  // Quem comenta é sempre o usuário do token (a API decide, não o corpo da requisição)
  DevTrack.api("/demandas/" + idDemanda + "/comentarios", {
    metodo: "POST",
    corpo: { texto: texto }
  }).then(function () {
    formComentario.reset();
    return carregarComentarios();
  }).catch(function (erro) {
    mostrarErro("erro-novo-comentario", erro.mensagem);
  });
});

// Botão "Cancelar demanda": abre a caixa que pede o motivo
document.getElementById("botao-cancelar").addEventListener("click", function () {
  caixaCancelamento.hidden = false;
  motivo.focus();
});

// Botão "Desistir": fecha a caixa sem cancelar nada
document.getElementById("botao-desistir").addEventListener("click", function () {
  caixaCancelamento.hidden = true;
  motivo.value = "";
  mostrarErro("erro-motivo", "");
});

// Botão "Confirmar cancelamento"
document.getElementById("botao-confirmar-cancelamento").addEventListener("click", function () {
  mostrarErro("erro-motivo", "");

  const texto = motivo.value.trim();
  if (texto.length < 10) {
    mostrarErro("erro-motivo", "O motivo precisa ter pelo menos 10 caracteres.");
    return;
  }

  DevTrack.api("/demandas/" + idDemanda + "/cancelar", {
    metodo: "POST",
    corpo: { motivo: texto }
  }).then(function (resposta) {
    motivo.value = "";
    mostrarDemanda(resposta.demanda);
    mostrarSucesso(resposta.mensagem);
    return carregarHistorico();
  }).catch(function (erro) {
    mostrarErro("erro-motivo", erro.mensagem);
  });
});

// Botão "Voltar": vai para a listagem
document.getElementById("botao-voltar").addEventListener("click", function () {
  window.location.href = "listagem-demandas.html";
});

// Botão "Editar": vai para a tela de edição levando o id da demanda
document.getElementById("botao-editar").addEventListener("click", function () {
  window.location.href = "editar-demanda.html?id=" + idDemanda;
});

// Botão "Marcar como Concluída": já escolhe o status Concluída
document.getElementById("botao-concluir").addEventListener("click", function () {
  status.value = "concluida";
  comentario.focus();
});

// Quando a tela abre: busca os dados da demanda na API
if (!idDemanda) {
  mostrarErroDaPagina("Nenhuma demanda informada. Abra esta tela pela listagem de demandas.");
} else {
  DevTrack.api("/demandas/" + idDemanda).then(function (demanda) {
    mostrarDemanda(demanda);
    return Promise.all([carregarComentarios(), carregarHistorico()]);
  }).catch(function (erro) {
    mostrarErroDaPagina(erro.mensagem);
  });
}
