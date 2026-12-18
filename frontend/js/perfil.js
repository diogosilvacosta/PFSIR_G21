// Ecrã 06 - Perfil: dados do utilizador, estatísticas e edição do próprio perfil
// perfil.html?id=<id> mostra o perfil de outra pessoa; sem id mostra o meu.
const idPedido = new URLSearchParams(location.search).get('id');
const souEu = !idPedido || idPedido === idUtilizadorAtual();
const idPerfil = souEu ? idUtilizadorAtual() : idPedido;

const aviso = document.getElementById('aviso');
const cabecalho = document.getElementById('cabecalho');
const resumo = document.getElementById('resumo');
const formPerfil = document.getElementById('form-perfil');
const bioContador = document.getElementById('bio-contador');

let perfil = null;

async function carregarPerfil() {
  try {
    perfil = await api(souEu ? '/users/eu' : `/users/${idPerfil}`);
    document.title = `${perfil.nome} · BoleIPVC`;
    cabecalho.innerHTML = htmlCabecalho(perfil);
    resumo.innerHTML = htmlResumo(perfil);
  } catch (erro) {
    cabecalho.innerHTML = '';
    mostrarAviso(aviso, erro.message, 'erro');
  }
}

function htmlCabecalho(p) {
  const desde = new Date(p.createdAt).toLocaleDateString('pt-PT', { month: 'long', year: 'numeric' });
  return `
    <div class="perfil-topo">
      <span class="avatar avatar--grande">${iniciais(p.nome)}</span>
      <div style="flex:1">
        <h1>${esc(p.nome)}</h1>
        <p class="suave">
          ${esc(p.curso || 'Curso por indicar')}${p.ano ? `, ${p.ano}.º ano` : ''}
          ${p.emailVerificado ? ' · <span class="etiqueta">email IPVC verificado</span>' : ''}
        </p>
        ${p.email ? `<p class="suave">${esc(p.email)}</p>` : ''}
      </div>
      ${souEu ? '<button class="botao botao--secundario" id="abrir-edicao" type="button">Editar perfil</button>' : ''}
    </div>
    ${p.bio ? `<p>${esc(p.bio)}</p>` : souEu ? '<p class="suave">Ainda não escreveste nada sobre ti.</p>' : ''}
    <p class="suave">Na BoleIPVC desde ${desde}</p>
    <div class="numeros">
      <div><strong>${p.boleiasDadas}</strong><span class="suave">boleias dadas</span></div>
      <div><strong>${p.estatisticas.boleiasComoPassageiro}</strong><span class="suave">como passageiro</span></div>
      <div><strong>${p.estatisticas.boleiasAtivas}</strong><span class="suave">boleias marcadas</span></div>
    </div>`;
}

function htmlResumo(p) {
  const { distribuicao, comoCondutor, comoPassageiro } = p.estatisticas;
  const total = p.totalAvaliacoes || 0;
  const barras = [5, 4, 3, 2, 1]
    .map((n) => {
      const qtd = distribuicao[n] || 0;
      const largura = total ? Math.round((qtd / total) * 100) : 0;
      return `<span>${n} ★</span><span class="barra"><span style="width:${largura}%"></span></span><span>${qtd}</span>`;
    })
    .join('');
  const papel = (r) => (r.total ? `${r.media.toFixed(1)} <span class="suave">(${r.total})</span>` : '<span class="suave">sem avaliações</span>');

  return `
    <h2>Avaliação</h2>
    <p><span class="preco">${(p.avaliacaoMedia || 0).toFixed(1)}</span>
       <span class="estrelas">${estrelas(p.avaliacaoMedia)}</span><br>
       <span class="suave">${total === 1 ? '1 avaliação' : `${total} avaliações`}</span></p>
    <div class="barras">${barras}</div>
    <ul class="lista" style="margin-top:1rem">
      <li class="linha linha--entre"><span>Como condutor</span><span>${papel(comoCondutor)}</span></li>
      <li class="linha linha--entre"><span>Como passageiro</span><span>${papel(comoPassageiro)}</span></li>
    </ul>`;
}

// ---------- Editar o meu perfil ----------

function abrirEdicao() {
  formPerfil.nome.value = perfil.nome;
  formPerfil.curso.value = perfil.curso || '';
  formPerfil.ano.value = perfil.ano || 1;
  formPerfil.bio.value = perfil.bio || '';
  atualizarContador();
  formPerfil.hidden = false;
  formPerfil.nome.focus();
}

function atualizarContador() {
  bioContador.textContent = `(${formPerfil.bio.value.length}/280)`;
}

cabecalho.addEventListener('click', (e) => {
  if (e.target.id === 'abrir-edicao') abrirEdicao();
});
document.getElementById('fechar-edicao').addEventListener('click', () => (formPerfil.hidden = true));
formPerfil.bio.addEventListener('input', atualizarContador);

formPerfil.addEventListener('submit', async (e) => {
  e.preventDefault();
  const nome = formPerfil.nome.value.trim();
  if (nome.length < 2) return mostrarAviso(aviso, 'O nome tem de ter pelo menos 2 letras.', 'erro');

  try {
    const atualizado = await api('/users/eu', {
      metodo: 'PATCH',
      corpo: { nome, curso: formPerfil.curso.value.trim(), ano: Number(formPerfil.ano.value), bio: formPerfil.bio.value.trim() },
    });
    // O nome também aparece no topo: atualiza a sessão guardada
    const sessao = lerSessao();
    if (sessao) guardarSessao({ token: sessao.token, user: { ...sessao.user, nome: atualizado.nome || nome } });
    montarTopo();
    formPerfil.hidden = true;
    mostrarAviso(aviso, 'Perfil atualizado.');
    carregarPerfil();
  } catch (erro) {
    mostrarAviso(aviso, erro.message, 'erro');
  }
});

carregarPerfil();
