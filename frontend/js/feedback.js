// Questionário de feedback (evidências do teste com utilizadores e da avaliação por pares)
const form = document.getElementById('form-feedback');
const resultados = document.getElementById('resultados');
const aviso = document.getElementById('aviso');

const NOMES_TAREFAS = {
  procurar: 'Procurar uma boleia',
  reservar: 'Pedir lugar',
  oferecer: 'Oferecer uma boleia',
  chat: 'Usar o chat',
  mapa: 'Ver o mapa',
};
const NOMES = {
  estudante: 'Estudantes',
  docente: 'Docentes',
  funcionario: 'Funcionários',
  outro: 'Outros',
  'teste-utilizadores': 'Teste com utilizadores',
  'avaliacao-pares': 'Avaliação por pares',
};

// Botões 1..5 (ou 0..10) para cada escala
document.querySelectorAll('.escala').forEach((caixa) => {
  const { nome, min, max } = caixa.dataset;
  for (let n = Number(min); n <= Number(max); n++) {
    caixa.insertAdjacentHTML(
      'beforeend',
      `<label class="escala__opcao"><input type="radio" name="${nome}" value="${n}" required><span>${n}</span></label>`
    );
  }
});

// Separadores "Responder" / "Ver resultados"
const separadores = document.querySelectorAll('#separadores button');
function mostrar(ver) {
  separadores.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.ver === ver)));
  form.hidden = ver !== 'responder';
  resultados.hidden = ver !== 'resultados';
  esconderAviso(aviso);
  if (ver === 'resultados') carregarResultados();
}
separadores.forEach((b) => b.addEventListener('click', () => mostrar(b.dataset.ver)));

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const valor = (nome) => form.querySelector(`[name="${nome}"]:checked`)?.value;
  const corpo = {
    contexto: valor('contexto'),
    perfil: form.perfil.value,
    frequencia: form.frequencia.value,
    tarefas: [...form.querySelectorAll('[name="tarefas"]:checked')].map((c) => c.value),
    facilidade: Number(valor('facilidade')),
    utilidade: Number(valor('utilidade')),
    recomendaria: Number(valor('recomendaria')),
    gostou: form.gostou.value.trim(),
    dificuldades: form.dificuldades.value.trim(),
    sugestoes: form.sugestoes.value.trim(),
  };
  if (!valor('facilidade') || !valor('utilidade') || valor('recomendaria') === undefined) {
    return mostrarAviso(aviso, 'Responde às três perguntas de escala, por favor.', 'erro');
  }

  const botao = form.querySelector('button[type="submit"]');
  botao.disabled = true;
  try {
    await api('/feedback', { metodo: 'POST', corpo });
    form.reset();
    mostrar('resultados');
    mostrarAviso(aviso, 'Obrigado! A tua resposta foi guardada.');
  } catch (erro) {
    mostrarAviso(aviso, erro.message, 'erro');
  } finally {
    botao.disabled = false;
  }
});

const numero = (n) => String(n).replace('.', ',');

async function carregarResultados() {
  try {
    const r = await api('/feedback/resumo');
    document.getElementById('numeros').innerHTML = `
      <div class="cartao"><strong>${r.respostas}</strong><span class="suave">respostas</span></div>
      <div class="cartao"><strong>${numero(r.facilidade)}/5</strong><span class="suave">facilidade</span></div>
      <div class="cartao"><strong>${numero(r.utilidade)}/5</strong><span class="suave">utilidade</span></div>`;

    document.getElementById('tarefas').innerHTML = Object.entries(r.tarefasConcluidas)
      .map(
        ([t, pct]) => `
        <li>
          <div class="linha linha--entre"><span>${NOMES_TAREFAS[t]}</span><strong class="ranking__valor">${pct}%</strong></div>
          <div class="ranking__barra"><span style="width:${pct}%"></span></div>
        </li>`
      )
      .join('');

    const linhas = (obj) => Object.entries(obj).map(([k, v]) => `<li class="linha linha--entre"><span>${NOMES[k] || k}</span><strong>${v}</strong></li>`).join('');
    document.getElementById('perfis').innerHTML =
      (linhas(r.porContexto) + linhas(r.porPerfil)) || '<li class="suave">Ainda não há respostas.</li>';

    const bloco = (titulo, lista) => `
      <div class="cartao">
        <h2>${titulo}</h2>
        ${lista.length ? `<ul class="lista">${lista.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : '<p class="suave">Ainda sem comentários.</p>'}
      </div>`;
    document.getElementById('comentarios').innerHTML =
      bloco('O que gostaram', r.gostou) + bloco('Dificuldades', r.dificuldades) + bloco('Sugestões', r.sugestoes) +
      `<div class="cartao"><h2>Recomendariam?</h2><p><strong>${numero(r.recomendaria)}/10</strong> em média · NPS ${r.nps}</p></div>`;
  } catch (erro) {
    mostrarAviso(aviso, erro.message, 'erro');
  }
}

if (location.hash === '#resultados') mostrar('resultados');
