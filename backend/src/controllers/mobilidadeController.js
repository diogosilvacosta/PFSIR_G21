// Ecrã 07 - Mapa de mobilidade (colaborativo).
// Junta dados ANÓNIMOS da comunidade: boleias oferecidas, pedidos de lugar e pesquisas.
// Nada aqui identifica pessoas: só localidades, contagens e médias.
const Boleia = require('../models/Boleia');
const Reserva = require('../models/Reserva');
const Pesquisa = require('../models/Pesquisa');
const asyncHandler = require('../utils/asyncHandler');
const { LOCAIS, nomeDoLocal } = require('../utils/locais');

// Contador de percursos "Origem → Destino"
const criarPercurso = (origem, destino) => ({ origem, destino, pesquisas: 0, semResultados: 0, pedidos: 0, boleias: 0, lugares: 0 });

// GET /api/mobilidade?dias=30
const mapaMobilidade = asyncHandler(async (req, res) => {
  const dias = Math.min(Math.max(parseInt(req.query.dias, 10) || 30, 7), 90);
  const desde = new Date(Date.now() - dias * 24 * 60 * 60 * 1000);
  const semanas = dias / 7;

  const [boleias, reservas, pesquisas] = await Promise.all([
    Boleia.find({ createdAt: { $gte: desde }, estado: { $ne: 'cancelada' } })
      .select('origem.local destino.local lugaresTotal')
      .limit(5000)
      .lean(),
    Reserva.find({ createdAt: { $gte: desde } })
      .select('boleia')
      .populate('boleia', 'origem.local destino.local')
      .limit(5000)
      .lean(),
    Pesquisa.find({ createdAt: { $gte: desde } }).select('origem destino resultados').limit(20000).lean(),
  ]);

  const percursos = new Map();
  const percurso = (origemTexto, destinoTexto) => {
    const origem = nomeDoLocal(origemTexto) || 'Qualquer origem';
    const destino = nomeDoLocal(destinoTexto) || 'Qualquer destino';
    const chave = `${origem}→${destino}`;
    if (!percursos.has(chave)) percursos.set(chave, criarPercurso(origem, destino));
    return percursos.get(chave);
  };

  for (const b of boleias) {
    const p = percurso(b.origem?.local, b.destino?.local);
    p.boleias += 1;
    p.lugares += b.lugaresTotal || 0;
  }
  for (const r of reservas) {
    if (r.boleia) percurso(r.boleia.origem?.local, r.boleia.destino?.local).pedidos += 1;
  }
  for (const q of pesquisas) {
    // Pesquisas só com destino não dizem de onde vem a procura: ficam fora do mapa
    if (!q.origem) continue;
    const p = percurso(q.origem, q.destino);
    p.pesquisas += 1;
    if (q.resultados === 0) p.semResultados += 1;
  }

  // Procura = pesquisas + pedidos de lugar, por semana
  const lista = [...percursos.values()]
    .map((p) => ({ ...p, procuraPorSemana: Math.round(((p.pesquisas + p.pedidos) / semanas) * 10) / 10 }))
    .filter((p) => p.procuraPorSemana > 0 || p.boleias > 0)
    .sort((a, b) => b.procuraPorSemana - a.procuraPorSemana || b.boleias - a.boleias);

  // Localidades com coordenadas para desenhar no mapa
  const usados = new Set(lista.flatMap((p) => [p.origem, p.destino]));
  const locais = LOCAIS.filter((l) => usados.has(l.nome)).map(({ nome, lat, lng, escola }) => ({ nome, lat, lng, escola: Boolean(escola) }));

  // Onde falta oferta: a origem com mais pesquisas que não encontraram nenhuma boleia
  const faltaPorOrigem = new Map();
  for (const p of lista) faltaPorOrigem.set(p.origem, (faltaPorOrigem.get(p.origem) || 0) + p.semResultados);
  const [origemEmFalta, pesquisasSemBoleia] = [...faltaPorOrigem.entries()].sort((a, b) => b[1] - a[1])[0] || [null, 0];

  res.json({
    dias,
    totais: {
      boleias: boleias.length,
      lugares: boleias.reduce((soma, b) => soma + (b.lugaresTotal || 0), 0),
      pedidos: reservas.length,
      pesquisas: pesquisas.length,
    },
    percursos: lista.slice(0, 20),
    locais,
    falta: pesquisasSemBoleia > 0 ? { origem: origemEmFalta, pesquisasSemBoleia } : null,
  });
});

module.exports = { mapaMobilidade };
