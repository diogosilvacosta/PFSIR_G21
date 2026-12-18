// Ecrã 04 - Oferecer boleia: publicar uma boleia nova e gerir as que já ofereci
const form = document.getElementById('form-boleia');
const aviso = document.getElementById('aviso');
const lista = document.getElementById('minhas');
const botoesPreferencia = document.querySelectorAll('#preferencias button');
const botoesEstado = document.querySelectorAll('#filtro-estado button');
const tituloForm = document.getElementById('titulo-form');
const botaoSubmeter = document.getElementById('submeter');
const botaoCancelarEdicao = document.getElementById('cancelar-edicao');

let emEdicao = null; // id da boleia que está a ser editada (null = nova)
let estadoLista = 'ativa';

// Por omissão, a partida é amanhã às 8h
function valoresIniciais() {
  const amanha = new Date();
  amanha.setDate(amanha.getDate() + 1);
  amanha.setHours(8, 0, 0, 0);
  form.dataHora.value = paraInputDataHora(amanha);
  form.dataHora.min = paraInputDataHora(new Date());
}

botoesPreferencia.forEach((b) =>
  b.addEventListener('click', () => b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')))
);

// ---------- Formulário ----------

// Junta os campos no formato que a API espera
function lerFormulario() {
  const dataHora = new Date(form.dataHora.value);
  let chegada;
  if (form.horaChegada.value) {
    const [h, m] = form.horaChegada.value.split(':').map(Number);
    chegada = new Date(dataHora);
    chegada.setHours(h, m, 0, 0);
    if (chegada <= dataHora) chegada.setDate(chegada.getDate() + 1); // chega depois da meia-noite
  }

  return {
    origem: { local: form.origem.value.trim(), detalhe: form.origemDetalhe.value.trim(), hora: dataHora },
    destino: { local: form.destino.value.trim(), detalhe: form.destinoDetalhe.value.trim(), hora: chegada },
    paragens: form.paragens.value.split(',').map((p) => p.trim()).filter(Boolean).map((local) => ({ local })),
    dataHora,
    lugaresTotal: Number(form.lugaresTotal.value),
    preco: Number(form.preco.value),
    viatura: form.viatura.value.trim(),
    preferencias: [...botoesPreferencia].filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.textContent),
  };
}

// Validação no browser, para dar feedback antes de ir ao servidor (o servidor valida outra vez)
function validar(dados) {
  if (!dados.origem.local || !dados.destino.local) return 'Indica a partida e a chegada.';
  if (dados.origem.local.toLowerCase() === dados.destino.local.toLowerCase()) return 'A partida e a chegada não podem ser iguais.';
  if (Number.isNaN(dados.dataHora.getTime())) return 'Indica a data e hora de partida.';
  if (dados.dataHora <= new Date()) return 'A partida tem de ser no futuro.';
  if (!Number.isInteger(dados.lugaresTotal) || dados.lugaresTotal < 1 || dados.lugaresTotal > 8) return 'Os lugares têm de ser entre 1 e 8.';
  if (!(dados.preco >= 0 && dados.preco <= 50)) return 'O preço tem de ser entre 0 € e 50 €.';
  return null;
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  esconderAviso(aviso);
  const dados = lerFormulario();
  const erro = validar(dados);
  if (erro) return mostrarAviso(aviso, erro, 'erro');

  botaoSubmeter.disabled = true;
  try {
    if (emEdicao) {
      await api(`/boleias/${emEdicao}`, { metodo: 'PATCH', corpo: dados });
      mostrarAviso(aviso, 'Boleia atualizada.');
    } else {
      const nova = await api('/boleias', { metodo: 'POST', corpo: dados });
      aviso.innerHTML = `Boleia publicada! Já aparece na pesquisa. <a href="boleia.html?id=${nova._id}">Ver boleia</a>`;
      aviso.classList.remove('aviso--erro');
      aviso.hidden = false;
    }
    sairDaEdicao();
    mostrarEstado('ativa');
  } catch (erro) {
    mostrarAviso(aviso, erro.message, 'erro');
  } finally {
    botaoSubmeter.disabled = false;
  }
});

// ---------- Editar ----------

function entrarEmEdicao(b) {
  emEdicao = b._id;
  form.origem.value = b.origem.local;
  form.origemDetalhe.value = b.origem.detalhe || '';
  form.destino.value = b.destino.local;
  form.destinoDetalhe.value = b.destino.detalhe || '';
  form.paragens.value = (b.paragens || []).map((p) => p.local).join(', ');
  form.dataHora.value = paraInputDataHora(b.dataHora);
  form.horaChegada.value = b.destino.hora ? hora(b.destino.hora) : '';
  form.lugaresTotal.value = b.lugaresTotal;
  form.preco.value = b.preco;
  form.viatura.value = b.viatura || '';
  botoesPreferencia.forEach((btn) => btn.setAttribute('aria-pressed', String((b.preferencias || []).includes(btn.textContent))));

  tituloForm.textContent = 'Editar boleia';
  botaoSubmeter.textContent = 'Guardar alterações';
  botaoCancelarEdicao.hidden = false;
  form.scrollIntoView({ behavior: 'smooth' });
}

function sairDaEdicao() {
  emEdicao = null;
  form.reset();
  botoesPreferencia.forEach((b) => b.setAttribute('aria-pressed', 'false'));
  valoresIniciais();
  tituloForm.textContent = 'Oferecer boleia';
  botaoSubmeter.textContent = 'Publicar boleia';
  botaoCancelarEdicao.hidden = true;
}

botaoCancelarEdicao.addEventListener('click', sairDaEdicao);

// ---------- As minhas boleias ----------

let boleias = [];

function mostrarEstado(estado) {
  estadoLista = estado;
  botoesEstado.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.estado === estado)));
  carregarMinhas();
}

botoesEstado.forEach((b) => b.addEventListener('click', () => mostrarEstado(b.dataset.estado)));

async function carregarMinhas() {
  lista.innerHTML = '<li class="suave">A carregar…</li>';
  try {
    boleias = await api(`/boleias/minhas?estado=${estadoLista}`);
    lista.innerHTML = boleias.length ? boleias.map(itemBoleia).join('') : '<li class="suave">Nada por aqui.</li>';
  } catch (erro) {
    lista.innerHTML = `<li class="suave">${esc(erro.message)}</li>`;
  }
}

function itemBoleia(b) {
  const jaPartiu = new Date(b.dataHora) <= new Date();
  const ocupados = b.lugaresTotal - b.lugaresLivres;
  let acoes = '';
  if (b.estado === 'ativa') {
    acoes = jaPartiu
      ? `<button class="botao botao--pequeno" data-acao="concluir" data-id="${b._id}">Marcar como feita</button>`
      : `<button class="botao botao--secundario botao--pequeno" data-acao="editar" data-id="${b._id}">Editar</button>`;
    acoes += ` <button class="botao botao--perigo botao--pequeno" data-acao="cancelar" data-id="${b._id}">Cancelar</button>`;
  }

  return `
    <li>
      <div class="linha linha--entre">
        <a href="boleia.html?id=${b._id}"><strong>${esc(b.origem.local)} → ${esc(b.destino.local)}</strong></a>
        ${b.pedidosPendentes ? `<span class="etiqueta etiqueta--aviso">${b.pedidosPendentes} pedido${b.pedidosPendentes > 1 ? 's' : ''}</span>` : ''}
      </div>
      <p class="suave">${dia(b.dataHora)}, ${hora(b.dataHora)} · ${ocupados}/${b.lugaresTotal} ocupados · ${euros(b.preco)}</p>
      ${acoes ? `<div class="linha">${acoes}</div>` : ''}
    </li>`;
}

lista.addEventListener('click', async (e) => {
  const botao = e.target.closest('button[data-acao]');
  if (!botao) return;
  const { acao, id } = botao.dataset;
  const boleia = boleias.find((b) => b._id === id);

  if (acao === 'editar') return entrarEmEdicao(boleia);
  if (acao === 'cancelar' && !confirm('Cancelar esta boleia? Os passageiros com reserva perdem o lugar.')) return;

  botao.disabled = true;
  try {
    const resposta = await api(`/boleias/${id}/${acao}`, { metodo: 'PATCH' });
    if (acao === 'cancelar') {
      const n = resposta.reservasCanceladas;
      mostrarAviso(aviso, n ? `Boleia cancelada. ${n} reserva(s) também foram canceladas.` : 'Boleia cancelada.');
    } else {
      mostrarAviso(aviso, 'Boleia marcada como feita. Já podes avaliar os passageiros no teu perfil.');
    }
    if (emEdicao === id) sairDaEdicao();
    carregarMinhas();
  } catch (erro) {
    mostrarAviso(aviso, erro.message, 'erro');
    botao.disabled = false;
  }
});

valoresIniciais();
carregarMinhas();

// Tempo real: um pedido novo ou cancelado atualiza o número de pedidos pendentes
socketApp?.on('boleia-atualizada', carregarMinhas);
