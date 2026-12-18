// Pedaços de HTML reutilizados em várias páginas

// Cartão de uma boleia na lista de resultados (clicável, abre o detalhe).
// Segue o componente "Cartão de boleia" do Figma: condutor e preço, percurso e chips de hora e lugares.
function cartaoBoleia(b) {
  const c = b.condutor || {};
  const paragens = (b.paragens || []).map((p) => esc(p.local)).join(', ');
  const lugares = b.lugaresLivres === 1 ? '1 lugar livre' : `${b.lugaresLivres} lugares livres`;
  const media = (c.avaliacaoMedia || 0).toFixed(1).replace('.', ',');

  return `
    <a class="cartao boleia" href="boleia.html?id=${b._id}">
      <div class="boleia__topo">
        <span class="avatar">${iniciais(c.nome)}</span>
        <span class="boleia__condutor">
          <strong>${esc(c.nome)}</strong>
          <span class="suave"><img src="img/icon-estrela.svg" alt="" width="12" height="12"> ${media} · ${c.boleiasDadas || 0} boleias</span>
        </span>
        <span class="preco">${euros(b.preco)}</span>
      </div>
      <div class="boleia__percurso">
        <img src="img/icon-local.svg" alt="" width="16" height="16">
        <span>${esc(b.origem.local)}</span>
        <span class="suave" aria-label="para">→</span>
        <span>${esc(b.destino.local)}</span>
      </div>
      ${paragens ? `<p class="suave boleia__paragens">Passa por: ${paragens}</p>` : ''}
      <div class="boleia__chips">
        <span class="chip-info"><img src="img/icon-relogio.svg" alt="" width="14" height="14">${dia(b.dataHora)} · ${hora(b.origem.hora || b.dataHora)}</span>
        <span class="chip-info"><img src="img/icon-pessoas.svg" alt="" width="14" height="14">${lugares}</span>
      </div>
    </a>`;
}

// Etiqueta colorida com o estado de uma reserva ou boleia
function etiquetaEstado(estado) {
  const classes = {
    ativa: '',
    aceite: '',
    pendente: 'etiqueta--aviso',
    concluida: 'etiqueta--cinza',
    rejeitada: 'etiqueta--perigo',
    cancelada: 'etiqueta--perigo',
  };
  const nomes = { concluida: 'concluída' };
  return `<span class="etiqueta ${classes[estado] ?? ''}">${nomes[estado] || estado}</span>`;
}
