// Ecrã 06 - Avaliações: lista das avaliações recebidas e avaliar quem viajou comigo
// (usa idPerfil, souEu, aviso e carregarPerfil definidos em perfil.js)
const listaAvaliacoes = document.getElementById('avaliacoes');
const botaoMais = document.getElementById('mais');
const botoesPapel = document.querySelectorAll('#filtro-papel button');
const caixaPendentes = document.getElementById('caixa-pendentes');
const pendentes = document.getElementById('pendentes');

let papel = '';
let pagina = 1;

// ---------- Avaliações recebidas ----------

async function carregarAvaliacoes({ juntar = false } = {}) {
  if (!juntar) pagina = 1;
  try {
    const dados = await api(`/users/${idPerfil}/avaliacoes?pagina=${pagina}${papel ? `&papel=${papel}` : ''}`);
    const html = dados.avaliacoes.map(itemAvaliacao).join('');
    if (juntar) listaAvaliacoes.insertAdjacentHTML('beforeend', html);
    else listaAvaliacoes.innerHTML = html || '<li class="suave">Ainda não há avaliações.</li>';
    botaoMais.hidden = pagina >= dados.paginas;
  } catch (erro) {
    listaAvaliacoes.innerHTML = `<li class="suave">${esc(erro.message)}</li>`;
  }
}

function itemAvaliacao(a) {
  const autor = a.autor || { nome: 'Utilizador removido' };
  const viagem = a.boleia ? `${esc(a.boleia.origem.local)} → ${esc(a.boleia.destino.local)}` : '';
  const quando = new Date(a.createdAt).toLocaleDateString('pt-PT', { day: 'numeric', month: 'short' });
  return `
    <li>
      <div class="linha linha--entre">
        <a class="pessoa" href="perfil.html?id=${autor._id}" style="text-decoration:none;color:inherit">
          <span class="avatar">${iniciais(autor.nome)}</span>
          <span><strong>${esc(autor.nome)}</strong><br><span class="suave">${quando}${viagem ? ` · ${viagem}` : ''}</span></span>
        </a>
        <span class="estrelas" title="${a.estrelas} de 5">${estrelas(a.estrelas)}</span>
      </div>
      ${a.comentario ? `<p>${esc(a.comentario)}</p>` : ''}
      <span class="etiqueta etiqueta--cinza">como ${a.papel}</span>
    </li>`;
}

botoesPapel.forEach((b) =>
  b.addEventListener('click', () => {
    papel = b.dataset.papel;
    botoesPapel.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    carregarAvaliacoes();
  })
);

botaoMais.addEventListener('click', () => {
  pagina += 1;
  carregarAvaliacoes({ juntar: true });
});

// ---------- Avaliar (só no meu perfil) ----------

async function carregarPendentes() {
  if (!souEu) return;
  try {
    const lista = await api('/avaliacoes/pendentes');
    caixaPendentes.hidden = lista.length === 0;
    pendentes.innerHTML = lista.map(formAvaliar).join('');
  } catch (erro) {
    caixaPendentes.hidden = false;
    pendentes.innerHTML = `<p class="suave">${esc(erro.message)}</p>`;
  }
}

function formAvaliar(p) {
  const botoes = [1, 2, 3, 4, 5]
    .map((n) => `<button type="button" data-estrelas="${n}" aria-label="${n} estrela${n > 1 ? 's' : ''}">★</button>`)
    .join('');
  return `
    <form class="form-avaliar" data-boleia="${p.boleia._id}" data-avaliado="${p.avaliado._id}" style="border-top:1px solid var(--borda);padding-top:.75rem;margin-top:.75rem">
      <p><strong>${esc(p.avaliado.nome)}</strong> <span class="suave">(${p.papel})</span><br>
         <span class="suave">${esc(p.boleia.origem)} → ${esc(p.boleia.destino)}, ${dia(p.boleia.dataHora)}</span></p>
      <div class="escolher-estrelas" role="group" aria-label="Estrelas">${botoes}</div>
      <input type="hidden" name="estrelas" value="0">
      <div class="campo" style="margin-top:.5rem">
        <textarea name="comentario" maxlength="300" placeholder="Comentário (opcional)"></textarea>
      </div>
      <button class="botao botao--pequeno" type="submit">Enviar avaliação</button>
    </form>`;
}

// Clicar numa estrela pinta essa e as anteriores
pendentes.addEventListener('click', (e) => {
  const estrela = e.target.closest('button[data-estrelas]');
  if (!estrela) return;
  const form = estrela.closest('form');
  const valor = Number(estrela.dataset.estrelas);
  form.estrelas.value = valor;
  form.querySelectorAll('button[data-estrelas]').forEach((b) => b.classList.toggle('ativa', Number(b.dataset.estrelas) <= valor));
});

pendentes.addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target;
  const estrelasEscolhidas = Number(form.estrelas.value);
  if (!estrelasEscolhidas) return mostrarAviso(aviso, 'Escolhe de 1 a 5 estrelas.', 'erro');

  try {
    await api(`/boleias/${form.dataset.boleia}/avaliacoes`, {
      metodo: 'POST',
      corpo: { avaliado: form.dataset.avaliado, estrelas: estrelasEscolhidas, comentario: form.comentario.value.trim() },
    });
    mostrarAviso(aviso, 'Obrigado pela avaliação!');
    carregarPendentes();
  } catch (erro) {
    mostrarAviso(aviso, erro.message, 'erro');
  }
});

carregarAvaliacoes();
carregarPendentes();
