// Código partilhado por todas as páginas: pedidos à API, utilizador atual,
// formatação de datas/preços e o topo com a navegação.

// A API e o frontend são servidos pelo mesmo servidor Express, por isso basta o caminho.
const API = '/api';

// ---------- Sessão ----------
// Depois do login (ecrã 01) o token JWT e o utilizador ficam guardados no browser.
// O token vai no cabeçalho Authorization de cada pedido à API.
const CHAVE_SESSAO = 'boleipvc.sessao';
const PAGINAS_PUBLICAS = ['login.html', 'registo.html'];

function lerSessao() {
  try {
    const sessao = JSON.parse(localStorage.getItem(CHAVE_SESSAO));
    return sessao && sessao.token ? sessao : null;
  } catch {
    return null; // sem localStorage (ex.: modo privado) ou dados estragados
  }
}

function guardarSessao({ token, user }) {
  try {
    localStorage.setItem(CHAVE_SESSAO, JSON.stringify({ token, user: { _id: user._id, nome: user.nome } }));
  } catch {
    // sem localStorage a sessão não sobrevive a recarregar a página
  }
}

function terminarSessao() {
  try {
    localStorage.removeItem(CHAVE_SESSAO);
  } catch {
    // nada a fazer
  }
  location.href = 'login.html';
}

// Id do utilizador com sessão iniciada (ou null)
const idUtilizadorAtual = () => lerSessao()?.user._id ?? null;

const paginaAtual = () => location.pathname.split('/').pop() || 'index.html';

// Vai para o login guardando a página onde estava, para voltar lá depois de entrar
function irParaLogin() {
  const voltar = encodeURIComponent(paginaAtual() + location.search);
  location.replace(`login.html?voltar=${voltar}`);
}

// As páginas da app só abrem com sessão iniciada
if (!lerSessao() && !PAGINAS_PUBLICAS.includes(paginaAtual())) irParaLogin();

// Faz um pedido à API e devolve o JSON. Se a resposta for um erro, lança um Error
// com a mensagem que o backend enviou em { error }.
async function api(caminho, { metodo = 'GET', corpo } = {}) {
  const sessao = lerSessao();
  const opcoes = { method: metodo, headers: {} };
  if (sessao) opcoes.headers.Authorization = `Bearer ${sessao.token}`;
  if (corpo !== undefined) {
    opcoes.headers['Content-Type'] = 'application/json';
    opcoes.body = JSON.stringify(corpo);
  }

  let resposta;
  try {
    resposta = await fetch(API + caminho, opcoes);
  } catch {
    throw new Error('Não foi possível ligar ao servidor. Confirma que a API está a correr.');
  }

  const dados = await resposta.json().catch(() => ({}));
  // Token expirado ou inválido: limpa a sessão e volta ao login (menos no próprio login)
  if (resposta.status === 401 && sessao && !caminho.startsWith('/auth/')) {
    try {
      localStorage.removeItem(CHAVE_SESSAO);
    } catch {
      // nada a fazer
    }
    irParaLogin();
  }
  if (!resposta.ok) {
    // Guarda também o estado e a resposta, para casos como o aviso de horário sobreposto
    const erro = new Error(dados.error || `Erro ${resposta.status}`);
    erro.status = resposta.status;
    erro.dados = dados;
    throw erro;
  }
  return dados;
}

// ---------- Formatação ----------

const formatoHora = new Intl.DateTimeFormat('pt-PT', { hour: '2-digit', minute: '2-digit' });
const formatoDia = new Intl.DateTimeFormat('pt-PT', { weekday: 'short', day: 'numeric', month: 'short' });
const formatoEuro = new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'EUR' });

const hora = (data) => formatoHora.format(new Date(data));
const euros = (valor) => formatoEuro.format(valor);

// "Hoje", "Amanhã" ou "seg., 15 dez."
function dia(data) {
  const d = new Date(data);
  const hoje = new Date();
  const amanha = new Date();
  amanha.setDate(hoje.getDate() + 1);
  if (d.toDateString() === hoje.toDateString()) return 'Hoje';
  if (d.toDateString() === amanha.toDateString()) return 'Amanhã';
  return formatoDia.format(d);
}

// Data no formato AAAA-MM-DD na hora local (para os filtros da pesquisa)
function dataISO(d) {
  const mes = String(d.getMonth() + 1).padStart(2, '0');
  const diaMes = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mes}-${diaMes}`;
}

// Valor para um <input type="datetime-local"> a partir de uma data
function paraInputDataHora(data) {
  const d = new Date(data);
  const pad = (n) => String(n).padStart(2, '0');
  return `${dataISO(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

const iniciais = (nome = '?') =>
  nome
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

// "★★★★☆" para uma média de 0 a 5
function estrelas(media) {
  const cheias = Math.round(media || 0);
  return '★'.repeat(cheias) + '☆'.repeat(5 - cheias);
}

// Escapa texto vindo da API antes de o pôr em innerHTML (evita XSS:
// um utilizador que escrevesse <script> no nome ou na bio não corre código nos outros)
function esc(texto) {
  return String(texto ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// ---------- Mensagens ----------

// Mostra uma mensagem num elemento .aviso (tipo: 'ok' ou 'erro')
function mostrarAviso(elemento, texto, tipo = 'ok') {
  elemento.textContent = texto;
  elemento.classList.toggle('aviso--erro', tipo === 'erro');
  elemento.hidden = false;
  elemento.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function esconderAviso(elemento) {
  elemento.hidden = true;
}

// ---------- Topo ----------

const PAGINAS = [
  { href: 'index.html', nome: 'Início', icone: 'icon-inicio.svg' },
  { href: 'oferecer.html', nome: 'Oferecer', icone: 'icon-oferecer.svg' },
  { href: 'reservas.html', nome: 'Reservas', icone: 'icon-relogio.svg' },
  { href: 'chat.html', nome: 'Mensagens', icone: 'icon-mensagens.svg' },
  { href: 'perfil.html', nome: 'Perfil', icone: 'icon-perfil.svg' },
];

// Logótipo do protótipo: símbolo do carro + "Bole" azul e "IPVC" laranja
const LOGO = '<img src="img/logo-simbolo.svg" alt="" width="80" height="60"><span class="logo__texto">Bole<span>IPVC</span></span>';

function montarTopo() {
  const topo = document.getElementById('topo');
  if (!topo) return;
  const sessao = lerSessao();

  // Login e registo: só a marca, sem navegação
  if (!sessao || PAGINAS_PUBLICAS.includes(paginaAtual())) {
    topo.innerHTML = `
      <div class="topo__conteudo">
        <a class="logo" href="index.html" aria-label="BoleIPVC, página inicial">${LOGO}</a>
      </div>`;
    return;
  }

  const links = PAGINAS.map(
    (p) =>
      `<a href="${p.href}"${p.href === paginaAtual() ? ' aria-current="page"' : ''}><img src="img/${p.icone}" alt="" width="22" height="22">${p.nome}</a>`
  ).join('');

  topo.innerHTML = `
    <div class="topo__conteudo">
      <a class="logo" href="index.html" aria-label="BoleIPVC, página inicial">${LOGO}</a>
      <nav class="topo__nav" aria-label="Navegação principal">${links}</nav>
      <div class="topo__utilizador">
        <div class="sino">
          <button type="button" class="sino__botao" id="sino" aria-expanded="false" aria-controls="sino-painel" aria-label="Notificações">
            <img src="img/icon-sino.svg" alt="" width="20" height="20"><span class="sino__contador" id="sino-contador" hidden>0</span>
          </button>
          <div class="sino__painel" id="sino-painel" hidden>
            <div class="linha linha--entre"><strong>Notificações</strong><button type="button" class="ligacao" id="marcar-lidas">Marcar todas como lidas</button></div>
            <ul class="sino__lista" id="sino-lista"></ul>
          </div>
        </div>
        <a class="topo__eu" href="perfil.html"><span class="avatar avatar--mini">${iniciais(sessao.user.nome)}</span><span class="topo__nome">${esc(sessao.user.nome)}</span></a>
        <button type="button" class="topo__sair" id="sair">Sair</button>
      </div>
    </div>`;

  document.getElementById('sair').addEventListener('click', terminarSessao);
}

document.addEventListener('DOMContentLoaded', montarTopo);
