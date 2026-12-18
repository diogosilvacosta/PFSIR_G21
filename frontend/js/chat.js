// Ecrã 05 - Chat: uma conversa por boleia entre o condutor e os passageiros.
// chat.html?boleia=<id> abre logo a conversa dessa boleia.
// As mensagens enviam-se pela API (POST) e chegam aos outros por Socket.IO.

// Usada em tempo-real.js para não mostrar aviso de mensagens da conversa aberta
let boleiaDoChat = null;

const chat = document.getElementById('chat');
const aviso = document.getElementById('aviso');
const listaConversas = document.getElementById('conversas');
const semConversa = document.getElementById('sem-conversa');
const conversa = document.getElementById('conversa');
const caixaMensagens = document.getElementById('mensagens');
const listaMensagens = document.getElementById('lista-mensagens');
const botaoMais = document.getElementById('mais');
const aEscrever = document.getElementById('a-escrever');
const form = document.getElementById('form-mensagem');
const eu = idUtilizadorAtual();

let maisAntiga = null; // data da mensagem mais antiga carregada (para "ver anteriores")
const mostradas = new Set(); // ids já no ecrã (a minha mensagem chega pela API e pelo socket)

// ---------- Lista de conversas ----------

async function carregarConversas() {
  try {
    const conversas = await api('/conversas');
    listaConversas.innerHTML = conversas.length
      ? conversas.map(itemConversa).join('')
      : '<li class="suave">Ainda não tens conversas. Pede lugar numa boleia ou oferece uma.</li>';
  } catch (erro) {
    listaConversas.innerHTML = `<li class="suave">${esc(erro.message)}</li>`;
  }
}

function itemConversa(c) {
  const b = c.boleia;
  const ultima = c.ultimaMensagem;
  const resumo = ultima ? esc(ultima.texto.length > 60 ? `${ultima.texto.slice(0, 60)}…` : ultima.texto) : 'Sem mensagens';
  return `
    <li>
      <a class="chat__item${String(b._id) === boleiaDoChat ? ' ativa' : ''}" href="chat.html?boleia=${b._id}" data-boleia="${b._id}">
        <strong>${esc(b.origem)} → ${esc(b.destino)}</strong>
        <span class="suave">${dia(b.dataHora)}, ${hora(b.dataHora)} · ${c.souCondutor ? 'és o condutor' : `condutor: ${esc(c.condutor.nome)}`}</span>
        <span class="chat__resumo">${resumo}</span>
      </a>
    </li>`;
}

listaConversas.addEventListener('click', (e) => {
  const link = e.target.closest('[data-boleia]');
  if (!link) return;
  e.preventDefault();
  history.pushState(null, '', link.href);
  abrirConversa(link.dataset.boleia);
});

window.addEventListener('popstate', () => {
  const id = new URLSearchParams(location.search).get('boleia');
  if (id) abrirConversa(id);
  else fecharConversa();
});

// ---------- Conversa aberta ----------

function htmlMensagem(m) {
  const minha = String(m.autor?._id || m.autor) === eu;
  return `
    <li class="chat__mensagem${minha ? ' chat__mensagem--minha' : ''}" data-id="${m._id}">
      ${minha ? '' : `<span class="chat__autor">${esc(m.autor?.nome || 'Utilizador')}</span>`}
      <span class="chat__texto">${esc(m.texto)}</span>
      <time class="chat__hora" datetime="${m.createdAt}">${dia(m.createdAt)}, ${hora(m.createdAt)}</time>
    </li>`;
}

function irParaFim() {
  caixaMensagens.scrollTop = caixaMensagens.scrollHeight;
}

function acrescentar(m) {
  if (mostradas.has(String(m._id))) return;
  mostradas.add(String(m._id));
  const perto = caixaMensagens.scrollHeight - caixaMensagens.scrollTop - caixaMensagens.clientHeight < 80;
  listaMensagens.insertAdjacentHTML('beforeend', htmlMensagem(m));
  const minha = String(m.autor?._id || m.autor) === eu;
  if (perto || minha) irParaFim();
}

async function abrirConversa(boleiaId) {
  if (boleiaDoChat && boleiaDoChat !== boleiaId) socketApp?.emit('sair-boleia', boleiaDoChat);
  boleiaDoChat = boleiaId;
  mostradas.clear();
  listaMensagens.innerHTML = '';
  esconderAviso(aviso);
  semConversa.hidden = true;
  conversa.hidden = false;
  chat.classList.add('chat--aberta');
  aEscrever.hidden = true;

  try {
    const dados = await api(`/boleias/${boleiaId}/mensagens`);
    const b = dados.boleia;
    document.getElementById('titulo-conversa').textContent = `${b.origem} → ${b.destino}`;
    document.getElementById('subtitulo-conversa').innerHTML =
      `${dia(b.dataHora)}, ${hora(b.dataHora)} · condutor: ${esc(b.condutor.nome)} · <a href="boleia.html?id=${b._id}">ver boleia</a>`;
    form.hidden = b.estado === 'cancelada';

    dados.mensagens.forEach((m) => mostradas.add(String(m._id)));
    listaMensagens.innerHTML = dados.mensagens.length
      ? dados.mensagens.map(htmlMensagem).join('')
      : '<li class="suave chat__inicio">Ainda não há mensagens. Combina aqui o ponto de encontro!</li>';
    maisAntiga = dados.mensagens[0]?.createdAt || null;
    botaoMais.hidden = !dados.haMais;
    irParaFim();

    socketApp?.emit('entrar-boleia', boleiaId);
    marcarConversaAtiva();
    form.texto.focus();
  } catch (erro) {
    conversa.hidden = true;
    semConversa.hidden = false;
    mostrarAviso(aviso, erro.message, 'erro');
  }
}

function fecharConversa() {
  if (boleiaDoChat) socketApp?.emit('sair-boleia', boleiaDoChat);
  boleiaDoChat = null;
  conversa.hidden = true;
  semConversa.hidden = false;
  chat.classList.remove('chat--aberta');
  marcarConversaAtiva();
}

function marcarConversaAtiva() {
  listaConversas.querySelectorAll('[data-boleia]').forEach((a) => a.classList.toggle('ativa', a.dataset.boleia === boleiaDoChat));
}

document.getElementById('voltar').addEventListener('click', () => {
  history.pushState(null, '', 'chat.html');
  fecharConversa();
});

botaoMais.addEventListener('click', async () => {
  if (!maisAntiga) return;
  try {
    const alturaAntes = caixaMensagens.scrollHeight;
    const dados = await api(`/boleias/${boleiaDoChat}/mensagens?antes=${encodeURIComponent(maisAntiga)}`);
    dados.mensagens.forEach((m) => mostradas.add(String(m._id)));
    listaMensagens.insertAdjacentHTML('afterbegin', dados.mensagens.map(htmlMensagem).join(''));
    maisAntiga = dados.mensagens[0]?.createdAt || maisAntiga;
    botaoMais.hidden = !dados.haMais;
    // Mantém a posição de leitura depois de acrescentar em cima
    caixaMensagens.scrollTop += caixaMensagens.scrollHeight - alturaAntes;
  } catch (erro) {
    mostrarAviso(aviso, erro.message, 'erro');
  }
});

// ---------- Enviar ----------

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const texto = form.texto.value.trim();
  if (!texto || !boleiaDoChat) return;
  const botao = form.querySelector('button');
  botao.disabled = true;
  try {
    const mensagem = await api(`/boleias/${boleiaDoChat}/mensagens`, { metodo: 'POST', corpo: { texto } });
    listaMensagens.querySelector('.chat__inicio')?.remove();
    acrescentar(mensagem);
    form.texto.value = '';
    carregarConversas();
  } catch (erro) {
    mostrarAviso(aviso, erro.message, 'erro');
  } finally {
    botao.disabled = false;
    form.texto.focus();
  }
});

// Enter envia, Shift+Enter muda de linha
form.texto.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    form.requestSubmit();
  }
});

// Avisa os outros que estou a escrever (no máximo de 2 em 2 segundos)
let ultimoAviso = 0;
form.texto.addEventListener('input', () => {
  if (!boleiaDoChat || Date.now() - ultimoAviso < 2000) return;
  ultimoAviso = Date.now();
  socketApp?.emit('a-escrever', boleiaDoChat);
});

// ---------- Tempo real ----------

let esconderEscrever;
if (socketApp) {
  socketApp.on('mensagem', (m) => {
    if (String(m.boleia) === boleiaDoChat) {
      listaMensagens.querySelector('.chat__inicio')?.remove();
      acrescentar(m);
      aEscrever.hidden = true;
    }
    carregarConversas();
  });

  socketApp.on('a-escrever', ({ boleia, nome }) => {
    if (boleia !== boleiaDoChat) return;
    aEscrever.textContent = `${nome} está a escrever…`;
    aEscrever.hidden = false;
    clearTimeout(esconderEscrever);
    esconderEscrever = setTimeout(() => (aEscrever.hidden = true), 3000);
  });

  // Depois de perder a ligação (ex.: wifi), volta a entrar na sala da conversa aberta
  socketApp.on('connect', () => {
    if (boleiaDoChat) socketApp.emit('entrar-boleia', boleiaDoChat);
  });
}

// ---------- Arranque ----------

carregarConversas().then(() => {
  const inicial = new URLSearchParams(location.search).get('boleia');
  if (inicial) abrirConversa(inicial);
});
