// As minhas reservas (como passageiro): próximas e passadas, com opção de cancelar
const lista = document.getElementById('lista');
const aviso = document.getElementById('aviso');
const botoes = document.querySelectorAll('#filtro button');

let reservas = [];
let grupo = 'proximas';

// Próxima = boleia ativa, ainda não partiu e reserva pendente ou aceite
function eProxima(r) {
  return (
    r.boleia &&
    r.boleia.estado === 'ativa' &&
    new Date(r.boleia.dataHora) > new Date() &&
    (r.estado === 'pendente' || r.estado === 'aceite')
  );
}

async function carregar() {
  try {
    reservas = await api('/reservas/minhas');
    mostrar();
  } catch (erro) {
    mostrarAviso(aviso, erro.message, 'erro');
  }
}

function mostrar() {
  const filtradas = reservas.filter((r) => (grupo === 'proximas' ? eProxima(r) : !eProxima(r)));
  if (grupo === 'proximas') filtradas.sort((a, b) => new Date(a.boleia.dataHora) - new Date(b.boleia.dataHora));

  lista.innerHTML = filtradas.length
    ? filtradas.map(cartao).join('')
    : `<p class="vazio">${grupo === 'proximas' ? 'Não tens viagens marcadas. <a href="index.html">Procura uma boleia</a>.' : 'Ainda não tens histórico.'}</p>`;
}

// Da partida à chegada (sem hora de chegada conta 1 hora), como no servidor
function intervalo(b) {
  const inicio = new Date(b.dataHora).getTime();
  const chegada = b.destino?.hora ? new Date(b.destino.hora).getTime() : NaN;
  return [inicio, chegada > inicio ? chegada : inicio + 60 * 60 * 1000];
}

// Outra viagem próxima do utilizador que se sobrepõe a esta
function temSobreposicao(r) {
  if (!eProxima(r)) return false;
  const [a1, a2] = intervalo(r.boleia);
  return reservas.some((o) => {
    if (o === r || !eProxima(o)) return false;
    const [b1, b2] = intervalo(o.boleia);
    return a1 < b2 && b1 < a2;
  });
}

function cartao(r) {
  const b = r.boleia;
  if (!b) return '';
  const podeCancelar = eProxima(r);
  const sobreposta = temSobreposicao(r)
    ? `<p class="suave"><span class="etiqueta etiqueta--aviso">Horário sobreposto</span> Tens outra viagem à mesma hora. ${
        r.estado === 'pendente' ? 'Se já tens lugar na outra, cancela este pedido.' : ''
      }</p>`
    : '';
  return `
    <div class="cartao">
      <div class="linha linha--entre">
        <span class="etiqueta etiqueta--cinza">${dia(b.dataHora)}, ${hora(b.dataHora)}</span>
        ${etiquetaEstado(r.estado)}
      </div>
      <h2 style="margin-top:.5rem"><a href="boleia.html?id=${b._id}">${esc(b.origem.local)} → ${esc(b.destino.local)}</a></h2>
      <p class="suave">Condutor: ${esc(b.condutor?.nome)} · ${r.lugares} lugar${r.lugares > 1 ? 'es' : ''} · ${euros(b.preco * r.lugares)}</p>
      ${sobreposta}
      ${podeCancelar ? `<button class="botao botao--perigo botao--pequeno" data-reserva="${r._id}">Cancelar reserva</button>` : ''}
    </div>`;
}

botoes.forEach((b) =>
  b.addEventListener('click', () => {
    grupo = b.dataset.grupo;
    botoes.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    mostrar();
  })
);

lista.addEventListener('click', async (e) => {
  const botao = e.target.closest('button[data-reserva]');
  if (!botao || !confirm('Cancelar esta reserva?')) return;
  botao.disabled = true;
  try {
    await api(`/reservas/${botao.dataset.reserva}/cancelar`, { metodo: 'PATCH' });
    mostrarAviso(aviso, 'Reserva cancelada.');
    carregar();
  } catch (erro) {
    mostrarAviso(aviso, erro.message, 'erro');
    botao.disabled = false;
  }
});

carregar();

// Tempo real: quando o condutor responde ou cancela, a lista atualiza sozinha
socketApp?.on('boleia-atualizada', carregar);
