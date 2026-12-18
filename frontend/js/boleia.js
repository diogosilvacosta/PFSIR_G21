// Ecrã 03 - Detalhe da boleia: reservar lugar (passageiro) e responder aos pedidos (condutor)
const id = new URLSearchParams(location.search).get('id');
const conteudo = document.getElementById('conteudo');
const aviso = document.getElementById('aviso');

async function carregar() {
  if (!id) {
    conteudo.innerHTML = '<p class="vazio">Boleia não indicada. <a href="index.html">Volta à pesquisa</a>.</p>';
    return;
  }
  try {
    const boleia = await api(`/boleias/${id}`);
    document.title = `${boleia.origem.local} → ${boleia.destino.local} · BoleIPVC`;
    conteudo.innerHTML = detalhe(boleia) + `<aside id="lateral">${lateral(boleia)}</aside>`;
    if (boleia.souCondutor) carregarPedidos();
  } catch (erro) {
    conteudo.innerHTML = '';
    mostrarAviso(aviso, erro.message, 'erro');
  }
}

function detalhe(b) {
  const c = b.condutor;
  const paragens = (b.paragens || [])
    .map((p) => `<span class="percurso__hora">${p.hora ? hora(p.hora) : '·'}</span><span class="percurso__local">${esc(p.local)}</span>`)
    .join('');
  const preferencias = (b.preferencias || []).map((p) => `<span class="etiqueta etiqueta--cinza">${esc(p)}</span>`).join(' ');
  const passageiros = b.passageiros.length
    ? b.passageiros.map((p) => `<li><a href="perfil.html?id=${p._id}">${esc(p.nome)}</a>${p.lugares > 1 ? ` (${p.lugares} lugares)` : ''}</li>`).join('')
    : '<li class="suave">Ainda ninguém</li>';

  return `
    <section>
      <div class="cartao">
        <div class="linha linha--entre">
          <span class="etiqueta">${dia(b.dataHora)}</span>
          ${b.estado !== 'ativa' ? etiquetaEstado(b.estado) : ''}
        </div>
        <h1>${esc(b.origem.local)} → ${esc(b.destino.local)}</h1>
        <div class="percurso">
          <span class="percurso__hora">${hora(b.origem.hora || b.dataHora)}</span>
          <span class="percurso__local">${esc(b.origem.local)} <small>${esc(b.origem.detalhe)}</small></span>
          ${paragens}
          <span class="percurso__hora">${b.destino.hora ? hora(b.destino.hora) : ''}</span>
          <span class="percurso__local">${esc(b.destino.local)} <small>${esc(b.destino.detalhe)}</small></span>
        </div>
        <div class="linha">
          <span class="preco">${euros(b.preco)}</span><span class="suave">por pessoa</span>
        </div>
      </div>

      <div class="cartao">
        <h2>Condutor</h2>
        <a class="pessoa" href="perfil.html?id=${c._id}" style="text-decoration:none;color:inherit">
          <span class="avatar">${iniciais(c.nome)}</span>
          <span>
            <strong>${esc(c.nome)}</strong> ${c.emailVerificado ? '<span class="etiqueta">verificado</span>' : ''}<br>
            <span class="suave">${esc(c.curso)}${c.ano ? `, ${c.ano}.º ano` : ''} · <span class="estrelas">★</span> ${(c.avaliacaoMedia || 0).toFixed(1)} · ${c.boleiasDadas || 0} boleias</span>
          </span>
        </a>
        ${b.viatura ? `<p><strong>Viatura:</strong> ${esc(b.viatura)}</p>` : ''}
        ${preferencias ? `<p class="linha">${preferencias}</p>` : ''}
      </div>

      <div class="cartao">
        <h2>Passageiros</h2>
        <p class="suave">${b.lugaresLivres} de ${b.lugaresTotal} lugares livres</p>
        <ul>${passageiros}</ul>
      </div>
    </section>`;
}

// Caixa da direita: muda conforme sou o condutor, já reservei ou ainda não
function lateral(b) {
  if (b.souCondutor) {
    return `
      <div class="cartao">
        <h2>Pedidos de reserva</h2>
        <div id="pedidos"><p class="suave">A carregar…</p></div>
        <p><a class="botao botao--secundario" href="chat.html?boleia=${b._id}">💬 Chat com os passageiros</a></p>
        <p><a href="oferecer.html">Gerir as minhas boleias</a></p>
      </div>`;
  }

  if (b.minhaReserva) {
    const r = b.minhaReserva;
    const texto = r.estado === 'pendente' ? 'O condutor ainda não respondeu ao teu pedido.' : 'Tens lugar nesta boleia. Boa viagem!';
    return `
      <div class="cartao">
        <h2>A tua reserva</h2>
        <p>${etiquetaEstado(r.estado)} ${r.lugares} lugar${r.lugares > 1 ? 'es' : ''}</p>
        <p class="suave">${texto}</p>
        <p><a class="botao botao--secundario" href="chat.html?boleia=${b._id}">💬 Falar com o condutor</a></p>
        <button class="botao botao--perigo" data-acao="cancelar" data-reserva="${r._id}">Cancelar reserva</button>
      </div>`;
  }

  if (b.estado !== 'ativa' || b.lugaresLivres === 0) {
    return `<div class="cartao"><h2>Reservar</h2><p class="suave">Esta boleia já não aceita reservas.</p></div>`;
  }

  const opcoes = Array.from({ length: b.lugaresLivres }, (_, i) => `<option value="${i + 1}">${i + 1}</option>`).join('');
  return `
    <form class="cartao" id="form-reserva">
      <h2>Reservar lugar</h2>
      <div class="campo">
        <label for="lugares">Lugares</label>
        <select id="lugares" name="lugares">${opcoes}</select>
      </div>
      <p class="suave">O condutor tem de aceitar o pedido.</p>
      <button class="botao" type="submit" style="width:100%">Pedir lugar · ${euros(b.preco)}</button>
    </form>`;
}

async function carregarPedidos() {
  const caixa = document.getElementById('pedidos');
  try {
    const pedidos = await api(`/boleias/${id}/reservas`);
    const ativos = pedidos.filter((p) => p.estado === 'pendente' || p.estado === 'aceite');
    caixa.innerHTML = ativos.length
      ? `<ul class="lista">${ativos.map(pedido).join('')}</ul>`
      : '<p class="suave">Ainda não tens pedidos.</p>';
  } catch (erro) {
    caixa.innerHTML = `<p class="suave">${esc(erro.message)}</p>`;
  }
}

function pedido(r) {
  const p = r.passageiro || { nome: 'Utilizador removido' };
  const botoes = r.estado === 'pendente'
    ? `<div class="linha">
         <button class="botao botao--pequeno" data-acao="aceitar" data-reserva="${r._id}">Aceitar</button>
         <button class="botao botao--perigo botao--pequeno" data-acao="rejeitar" data-reserva="${r._id}">Rejeitar</button>
       </div>`
    : '';
  return `
    <li>
      <div class="linha linha--entre">
        <a href="perfil.html?id=${p._id}">${esc(p.nome)}</a>
        ${etiquetaEstado(r.estado)}
      </div>
      <p class="suave">${r.lugares} lugar${r.lugares > 1 ? 'es' : ''} · <span class="estrelas">★</span> ${(p.avaliacaoMedia || 0).toFixed(1)}</p>
      ${botoes}
    </li>`;
}

// Um só listener para todos os botões (aceitar, rejeitar, cancelar) e para o formulário
conteudo.addEventListener('click', async (e) => {
  const botao = e.target.closest('button[data-acao]');
  if (!botao) return;
  const { acao, reserva } = botao.dataset;
  if (acao === 'cancelar' && !confirm('Cancelar a tua reserva?')) return;

  botao.disabled = true;
  try {
    await api(`/reservas/${reserva}/${acao}`, { metodo: 'PATCH' });
    const mensagens = { aceitar: 'Pedido aceite.', rejeitar: 'Pedido rejeitado.', cancelar: 'Reserva cancelada.' };
    mostrarAviso(aviso, mensagens[acao]);
    await carregar();
  } catch (erro) {
    mostrarAviso(aviso, erro.message, 'erro');
    botao.disabled = false;
  }
});

conteudo.addEventListener('submit', async (e) => {
  if (e.target.id !== 'form-reserva') return;
  e.preventDefault();
  const botao = e.target.querySelector('button');
  botao.disabled = true;
  try {
    await api(`/boleias/${id}/reservas`, { metodo: 'POST', corpo: { lugares: Number(e.target.lugares.value) } });
    mostrarAviso(aviso, 'Pedido enviado! Vais ver aqui quando o condutor responder.');
    await carregar();
  } catch (erro) {
    mostrarAviso(aviso, erro.message, 'erro');
    botao.disabled = false;
  }
});

carregar();

// Tempo real: quando alguém pede lugar, aceita, rejeita ou cancela, a página atualiza sozinha
socketApp?.on('boleia-atualizada', ({ boleia }) => {
  if (boleia === id) carregar();
});
