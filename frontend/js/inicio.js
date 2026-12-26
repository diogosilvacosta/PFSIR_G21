// Ecrã 02 - Página principal: pesquisar boleias por origem, destino e dia
const form = document.getElementById('pesquisa');
const campoData = document.getElementById('data');
const botoesDia = document.querySelectorAll('#filtros button');
const resultados = document.getElementById('resultados');
const contagem = document.getElementById('contagem');
const aviso = document.getElementById('aviso');

// "Olá, Diogo" com o primeiro nome de quem tem sessão
const primeiroNome = (lerSessao()?.user.nome || '').split(' ')[0];
if (primeiroNome) document.getElementById('ola').textContent = `Olá, ${primeiroNome}`;

let diaEscolhido = ''; // '' = todos, ou AAAA-MM-DD

function marcarFiltro(botaoAtivo) {
  botoesDia.forEach((b) => b.setAttribute('aria-pressed', String(b === botaoAtivo)));
}

botoesDia.forEach((botao) => {
  botao.addEventListener('click', () => {
    const d = new Date();
    if (botao.dataset.dia === 'amanha') d.setDate(d.getDate() + 1);
    diaEscolhido = botao.dataset.dia ? dataISO(d) : '';
    campoData.value = '';
    marcarFiltro(botao);
    procurar();
  });
});

campoData.addEventListener('change', () => {
  diaEscolhido = campoData.value;
  marcarFiltro(null);
  procurar();
});

form.addEventListener('submit', (e) => {
  e.preventDefault();
  procurar();
});

async function procurar() {
  esconderAviso(aviso);
  const parametros = new URLSearchParams();
  const origem = form.origem.value.trim();
  const destino = form.destino.value.trim();
  if (origem) parametros.set('origem', origem);
  if (destino) parametros.set('destino', destino);
  if (diaEscolhido) parametros.set('data', diaEscolhido);

  resultados.innerHTML = '<p class="vazio">A procurar…</p>';
  try {
    const boleias = await api(`/boleias?${parametros}`);
    contagem.textContent = boleias.length === 1 ? '1 boleia encontrada' : `${boleias.length} boleias encontradas`;
    resultados.innerHTML = boleias.length
      ? boleias.map(cartaoBoleia).join('')
      : '<p class="vazio">Não há boleias para esta pesquisa. Experimenta outro dia ou <a href="oferecer.html">oferece tu uma</a>.</p>';
  } catch (erro) {
    resultados.innerHTML = '';
    contagem.textContent = '';
    mostrarAviso(aviso, erro.message, 'erro');
  }
}

// Sugestões de localidades nos campos "De" e "Para" (se falhar, a pesquisa funciona na mesma)
async function carregarLocais() {
  try {
    const locais = await api('/boleias/locais');
    const lista = document.getElementById('locais');
    lista.innerHTML = locais.map((l) => `<option value="${esc(l)}"></option>`).join('');
  } catch {
    // sem sugestões
  }
}

procurar();
carregarLocais();
