// Controllers das boleias (ecrã 02 - pesquisa, ecrã 03 - detalhe)
const mongoose = require('mongoose');
const Boleia = require('../models/Boleia');
const Reserva = require('../models/Reserva');
const Pesquisa = require('../models/Pesquisa');
require('../models/User'); // regista o modelo User para o populate('condutor') funcionar
const asyncHandler = require('../utils/asyncHandler');
const { padraoSemAcentos } = require('../utils/texto');

// Campos do condutor que os cartões precisam (nada de email/password)
const CAMPOS_CONDUTOR = 'nome curso ano avaliacaoMedia boleiasDadas emailVerificado';

// GET /api/boleias?origem=Famalicão&destino=ESTG&data=2026-12-14
// Lista boleias ativas, futuras e com lugares livres, ordenadas pela hora.
const listarBoleias = asyncHandler(async (req, res) => {
  // Só aceita texto: ?origem[x]=1 chega como objeto e rebentava o escapeRegex (erro 500)
  const texto = (valor) => (typeof valor === 'string' ? valor.trim() : '');
  const origem = texto(req.query.origem);
  const destino = texto(req.query.destino);
  const data = texto(req.query.data);
  const agora = new Date();

  const filtro = { estado: 'ativa', lugaresLivres: { $gt: 0 }, dataHora: { $gte: agora } };

  // Pesquisa parcial, sem distinguir maiúsculas nem acentos:
  // "fama" e "famalicao" encontram "Famalicão"
  if (origem) filtro['origem.local'] = { $regex: padraoSemAcentos(origem), $options: 'i' };
  if (destino) filtro['destino.local'] = { $regex: padraoSemAcentos(destino), $options: 'i' };

  // Filtro por dia (formato AAAA-MM-DD): do início ao fim desse dia
  if (data) {
    const inicio = new Date(`${data}T00:00:00`);
    if (Number.isNaN(inicio.getTime())) {
      return res.status(400).json({ error: 'Data inválida, usa o formato AAAA-MM-DD' });
    }
    const fim = new Date(inicio);
    fim.setDate(fim.getDate() + 1);
    // Se o dia for hoje, não mostra boleias que já partiram
    filtro.dataHora = { $gte: inicio > agora ? inicio : agora, $lt: fim };
  }

  const boleias = await Boleia.find(filtro)
    .sort({ dataHora: 1 })
    .limit(50)
    .populate('condutor', CAMPOS_CONDUTOR);

  // Guarda a pesquisa de forma anónima para o mapa de mobilidade (só quando há origem ou destino).
  // Se falhar não estraga a pesquisa: o utilizador recebe na mesma as boleias.
  if (origem || destino) {
    Pesquisa.create({
      origem: origem.slice(0, 80) || undefined,
      destino: destino.slice(0, 80) || undefined,
      dia: data || undefined,
      resultados: boleias.length,
    }).catch(() => {});
  }

  res.json(boleias);
});

// GET /api/boleias/locais
// Localidades das boleias ativas e futuras, para sugerir enquanto se escreve na pesquisa.
const listarLocais = asyncHandler(async (req, res) => {
  const filtro = { estado: 'ativa', dataHora: { $gte: new Date() } };
  const [origens, destinos] = await Promise.all([
    Boleia.distinct('origem.local', filtro),
    Boleia.distinct('destino.local', filtro),
  ]);
  const locais = [...new Set([...origens, ...destinos])]
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b, 'pt'))
    .slice(0, 100);
  res.json(locais);
});

// GET /api/boleias/:id
// Detalhe de uma boleia + lista de passageiros aceites + a reserva do utilizador atual (se tiver)
const obterBoleia = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) return res.status(400).json({ error: 'Id inválido' });

  const boleia = await Boleia.findById(id).populate('condutor', CAMPOS_CONDUTOR);
  if (!boleia) return res.status(404).json({ error: 'Boleia não encontrada' });

  const aceites = await Reserva.find({ boleia: id, estado: 'aceite' }).populate('passageiro', 'nome');
  const minhaReserva = await Reserva.findOne({
    boleia: id,
    passageiro: req.user._id,
    estado: { $in: ['pendente', 'aceite'] },
  });

  res.json({
    ...boleia.toObject(),
    // Ignora reservas de utilizadores que já foram apagados (o populate devolve null)
    passageiros: aceites
      .filter((r) => r.passageiro)
      .map((r) => ({ _id: r.passageiro._id, nome: r.passageiro.nome, lugares: r.lugares })),
    minhaReserva, // null se o utilizador ainda não reservou
    // condutor é null se a conta dele tiver sido apagada
    souCondutor: Boolean(boleia.condutor && boleia.condutor._id.equals(req.user._id)),
  });
});

module.exports = { listarBoleias, listarLocais, obterBoleia };
