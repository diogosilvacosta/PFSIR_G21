// Ligação em tempo real (Socket.IO) e o sino de notificações no topo.
// Carregar depois de /socket.io/socket.io.js e de api.js.
//
// Outras páginas podem ouvir eventos com socketApp.on('mensagem', ...) ou
// socketApp.on('boleia-atualizada', ...).
const socketApp = (() => {
  const sessao = lerSessao();
  if (!sessao || typeof io !== 'function') return null;
  return io({ auth: { token: sessao.token } });
})();

let notificacoes = [];
let porLer = 0;

// Cada tipo de notificação tem uma bolinha de cor (em vez de emojis), definida no CSS
const TIPOS = ['pedido', 'aceite', 'rejeitada', 'cancelada', 'boleia-cancelada', 'concluida', 'mensagem', 'sobreposta'];
const marca = (tipo) => `<span class="notificacao__marca notificacao__marca--${TIPOS.includes(tipo) ? tipo : 'outra'}" aria-hidden="true"></span>`;

// "agora", "há 5 min", "há 2 h" ou a data
function haQuanto(data) {
  const minutos = Math.round((Date.now() - new Date(data)) / 60000);
  if (minutos < 1) return 'agora';
  if (minutos < 60) return `há ${minutos} min`;
  if (minutos < 24 * 60) return `há ${Math.round(minutos / 60)} h`;
  return `${dia(data)}, ${hora(data)}`;
}

function desenharSino() {
  const contador = document.getElementById('sino-contador');
  const lista = document.getElementById('sino-lista');
  if (!contador || !lista) return;

  contador.textContent = porLer > 9 ? '9+' : String(porLer);
  contador.hidden = porLer === 0;
  document.getElementById('sino').setAttribute('aria-label', `Notificações (${porLer} por ler)`);

  lista.innerHTML = notificacoes.length
    ? notificacoes
        .map(
          (n) => `
          <li class="${n.lida ? '' : 'nao-lida'}">
            <a href="${esc(n.link || '#')}" data-notificacao="${n._id}">
              ${marca(n.tipo)}
              <span>${esc(n.texto)}<br><small class="suave">${haQuanto(n.createdAt)}</small></span>
            </a>
          </li>`
        )
        .join('')
    : '<li class="suave sino__vazio">Ainda não tens notificações.</li>';
}

async function carregarNotificacoes() {
  try {
    ({ notificacoes, porLer } = await api('/notificacoes'));
    desenharSino();
  } catch {
    // sem notificações não é grave, a app continua a funcionar
  }
}

// Aviso que aparece uns segundos no canto do ecrã
function mostrarToast(n) {
  let pilha = document.getElementById('toasts');
  if (!pilha) {
    pilha = document.createElement('div');
    pilha.id = 'toasts';
    pilha.className = 'toasts';
    pilha.setAttribute('role', 'status');
    pilha.setAttribute('aria-live', 'polite');
    document.body.appendChild(pilha);
  }
  const toast = document.createElement('a');
  toast.className = 'toast';
  toast.href = n.link || '#';
  toast.innerHTML = `${marca(n.tipo)}<span>${esc(n.texto)}</span>`;
  pilha.appendChild(toast);
  setTimeout(() => toast.remove(), 6000);
}

function ligarSino() {
  const sino = document.getElementById('sino');
  const painel = document.getElementById('sino-painel');
  if (!sino || !painel) return;

  sino.addEventListener('click', (e) => {
    e.stopPropagation();
    painel.hidden = !painel.hidden;
    sino.setAttribute('aria-expanded', String(!painel.hidden));
  });
  document.addEventListener('click', (e) => {
    if (!painel.hidden && !painel.contains(e.target)) {
      painel.hidden = true;
      sino.setAttribute('aria-expanded', 'false');
    }
  });

  document.getElementById('marcar-lidas').addEventListener('click', async () => {
    await api('/notificacoes/lidas', { metodo: 'PATCH' }).catch(() => {});
    notificacoes = notificacoes.map((n) => ({ ...n, lida: true }));
    porLer = 0;
    desenharSino();
  });

  // Ao abrir uma notificação marca-a como lida (sem esperar pela resposta)
  document.getElementById('sino-lista').addEventListener('click', (e) => {
    const link = e.target.closest('[data-notificacao]');
    if (link) api(`/notificacoes/${link.dataset.notificacao}/lida`, { metodo: 'PATCH' }).catch(() => {});
  });

  desenharSino();
  carregarNotificacoes();
}

if (socketApp) {
  socketApp.on('notificacao', (n) => {
    notificacoes = [n, ...notificacoes].slice(0, 30);
    porLer += 1;
    desenharSino();
    // No chat dessa boleia a mensagem já aparece no ecrã, não é preciso aviso
    const chatAberto = n.tipo === 'mensagem' && typeof boleiaDoChat !== 'undefined' && boleiaDoChat === String(n.boleia);
    if (!chatAberto) mostrarToast(n);
  });

  // Se a sessão expirou entretanto, volta ao login
  socketApp.on('connect_error', (erro) => {
    if (/Sessão|conta/.test(erro.message)) terminarSessao();
  });

  document.addEventListener('DOMContentLoaded', ligarSino);
}
