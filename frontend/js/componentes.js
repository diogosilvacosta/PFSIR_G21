// Pedaços de HTML reutilizados em várias páginas

// Cartão de uma boleia na lista de resultados (clicável, abre o detalhe)
function cartaoBoleia(b) {
  const c = b.condutor || {};
  const paragens = (b.paragens || []).map((p) => esc(p.local)).join(', ');
  const lugares = b.lugaresLivres === 1 ? '1 lugar livre' : `${b.lugaresLivres} lugares livres`;

  return `
    <a class="cartao boleia" href="boleia.html?id=${b._id}">
      <div class="linha linha--entre">
        <span class="etiqueta">${dia(b.dataHora)}</span>
        <span class="preco">${euros(b.preco)}</span>
      </div>
      <div class="percurso">
        <span class="percurso__hora">${hora(b.origem.hora || b.dataHora)}</span>
        <span class="percurso__local">${esc(b.origem.local)} <small>${esc(b.origem.detalhe)}</small></span>
        <span class="percurso__hora">${b.destino.hora ? hora(b.destino.hora) : ''}</span>
        <span class="percurso__local">${esc(b.destino.local)} <small>${esc(b.destino.detalhe)}</small></span>
      </div>
      ${paragens ? `<p class="suave">Passa por: ${paragens}</p>` : ''}
      <div class="linha linha--entre">
        <div class="pessoa">
          <span class="avatar">${iniciais(c.nome)}</span>
          <span>
            <strong>${esc(c.nome)}</strong><br>
            <span class="suave"><span class="estrelas">★</span> ${(c.avaliacaoMedia || 0).toFixed(1)} · ${c.boleiasDadas || 0} boleias</span>
          </span>
        </div>
        <span class="etiqueta etiqueta--cinza">${lugares}</span>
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
