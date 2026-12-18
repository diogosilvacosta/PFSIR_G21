// Ecrã 07 - Mapa de mobilidade (colaborativo): para onde a comunidade quer ir e onde falta oferta.
// Usa o Leaflet com o mapa do OpenStreetMap. Os dados vêm de /api/mobilidade (anónimos).
const aviso = document.getElementById('aviso');
const AZUL = '#0b4f8a';
const LARANJA = '#f26b1d';

const numero = (n) => new Intl.NumberFormat('pt-PT', { maximumFractionDigits: 1 }).format(n);

function desenharMapa({ percursos, locais }) {
  const mapa = L.map('mapa', { scrollWheelZoom: false });
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 18,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).addTo(mapa);

  const coordenadas = new Map(locais.map((l) => [l.nome, [l.lat, l.lng]]));
  const maior = Math.max(1, ...percursos.map((p) => p.procuraPorSemana));

  // Uma linha por percurso, mais grossa quanto mais procurado
  for (const p of percursos) {
    const de = coordenadas.get(p.origem);
    const para = coordenadas.get(p.destino);
    if (!de || !para) continue;
    L.polyline([de, para], {
      color: LARANJA,
      weight: 2 + (8 * p.procuraPorSemana) / maior,
      opacity: 0.75,
    })
      .bindTooltip(`${esc(p.origem)} → ${esc(p.destino)}: ${numero(p.procuraPorSemana)} pedidos/sem.`)
      .addTo(mapa);
  }

  // Escolas a azul (maiores) e localidades a laranja, com o nome sempre visível
  for (const l of locais) {
    L.circleMarker([l.lat, l.lng], {
      radius: l.escola ? 9 : 6,
      color: '#fff',
      weight: 2,
      fillColor: l.escola ? AZUL : LARANJA,
      fillOpacity: 1,
    })
      .bindTooltip(esc(l.nome), { permanent: true, direction: 'right', offset: [8, 0], className: 'mapa__nome' })
      .addTo(mapa);
  }

  const pontos = [...coordenadas.values()];
  if (pontos.length) mapa.fitBounds(pontos, { padding: [30, 30] });
  else mapa.setView([41.6937, -8.8462], 10); // ESTG
}

function desenharRanking(percursos) {
  const lista = document.getElementById('ranking');
  const top = percursos.filter((p) => p.procuraPorSemana > 0).slice(0, 6);
  if (!top.length) {
    lista.innerHTML = '<li class="suave">Ainda não há dados suficientes.</li>';
    return;
  }
  const maior = top[0].procuraPorSemana;
  lista.innerHTML = top
    .map(
      (p) => `
      <li>
        <div class="linha linha--entre">
          <span>${esc(p.origem)} → ${esc(p.destino)}</span>
          <strong class="ranking__valor">${numero(p.procuraPorSemana)} pedidos/sem.</strong>
        </div>
        <div class="ranking__barra"><span style="width:${Math.max(4, (100 * p.procuraPorSemana) / maior)}%"></span></div>
        <span class="suave ranking__oferta">${p.boleias} boleia${p.boleias === 1 ? '' : 's'} oferecida${p.boleias === 1 ? '' : 's'} · ${p.lugares} lugares</span>
      </li>`
    )
    .join('');
}

function desenharTotais(t) {
  document.getElementById('totais').innerHTML = `
    <div class="cartao"><strong>${t.boleias}</strong><span class="suave">boleias oferecidas</span></div>
    <div class="cartao"><strong>${t.lugares}</strong><span class="suave">lugares partilhados</span></div>
    <div class="cartao"><strong>${t.pesquisas + t.pedidos}</strong><span class="suave">pedidos e pesquisas</span></div>`;
}

async function carregar() {
  try {
    const dados = await api('/mobilidade');
    document.getElementById('dias').textContent = dados.dias;
    desenharMapa(dados);
    desenharRanking(dados.percursos);
    desenharTotais(dados.totais);

    if (dados.falta) {
      document.getElementById('falta-texto').textContent =
        `${dados.falta.pesquisasSemBoleia} pesquisas vindas de ${dados.falta.origem} não encontraram nenhuma boleia. ` +
        'Estes dados podem apoiar propostas à escola e à autarquia.';
      document.getElementById('falta').hidden = false;
    }
  } catch (erro) {
    mostrarAviso(aviso, erro.message, 'erro');
  }
}

carregar();
