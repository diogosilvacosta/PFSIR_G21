// Controllers do condutor (ecrã 04 - oferecer boleia e gerir as boleias que ofereceu)
const mongoose = require('mongoose');
const Boleia = require('../models/Boleia');
const Reserva = require('../models/Reserva');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const { notificar, descreverBoleia } = require('../utils/notificar');

// Campos que o condutor pode preencher. Tudo o resto (condutor, lugaresLivres, estado)
// é decidido pelo servidor, para ninguém criar boleias em nome de outro ou com lugares a mais.
const CAMPOS_EDITAVEIS = ['origem', 'destino', 'paragens', 'dataHora', 'lugaresTotal', 'preco', 'viatura', 'preferencias'];

const escolherCampos = (body) => {
  const dados = {};
  for (const campo of CAMPOS_EDITAVEIS) {
    if (body[campo] !== undefined) dados[campo] = body[campo];
  }
  return dados;
};

// Regras que o schema sozinho não garante
const validarOferta = (dados, { parcial = false } = {}) => {
  if (!parcial || dados.dataHora !== undefined) {
    const data = new Date(dados.dataHora);
    if (Number.isNaN(data.getTime())) return 'Data/hora de partida inválida';
    if (data <= new Date()) return 'A data/hora de partida tem de ser no futuro';
  }
  if (dados.origem?.local && dados.destino?.local &&
      dados.origem.local.trim().toLowerCase() === dados.destino.local.trim().toLowerCase()) {
    return 'A origem e o destino não podem ser iguais';
  }
  if (dados.preco !== undefined && Number(dados.preco) > 50) return 'O preço por pessoa não pode passar de 50 €';
  if (dados.paragens !== undefined && (!Array.isArray(dados.paragens) || dados.paragens.length > 5)) {
    return 'Podes indicar no máximo 5 paragens';
  }
  if (dados.preferencias !== undefined && (!Array.isArray(dados.preferencias) || dados.preferencias.length > 10)) {
    return 'As preferências têm de ser uma lista (máximo 10)';
  }
  return null;
};

// Carrega a boleia e confirma que quem pede é o condutor
const carregarMinhaBoleia = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(400).json({ error: 'Id inválido' });
    return null;
  }
  const boleia = await Boleia.findById(req.params.id);
  if (!boleia) {
    res.status(404).json({ error: 'Boleia não encontrada' });
    return null;
  }
  if (!boleia.condutor.equals(req.user._id)) {
    res.status(403).json({ error: 'Só o condutor pode alterar esta boleia' });
    return null;
  }
  return boleia;
};

// POST /api/boleias
// body: { origem: { local, detalhe }, destino: { local, detalhe }, paragens: [], dataHora,
//         lugaresTotal, preco, viatura, preferencias: [] }
const criarBoleia = asyncHandler(async (req, res) => {
  const dados = escolherCampos(req.body);
  const erro = validarOferta(dados);
  if (erro) return res.status(400).json({ error: erro });

  // A hora no ponto de origem é a hora de partida, se não vier preenchida
  if (dados.origem && !dados.origem.hora) dados.origem.hora = dados.dataHora;

  const boleia = await Boleia.create({ ...dados, condutor: req.user._id });
  res.status(201).json(boleia);
});

// GET /api/boleias/minhas?estado=ativa
// Boleias que o utilizador ofereceu, com o número de pedidos pendentes de cada uma
const minhasBoleias = asyncHandler(async (req, res) => {
  const filtro = { condutor: req.user._id };
  // Só aceita estados válidos (evita que ?estado[$ne]=x chegue ao MongoDB como operador)
  if (['ativa', 'cancelada', 'concluida'].includes(req.query.estado)) filtro.estado = req.query.estado;

  const boleias = await Boleia.find(filtro).sort({ dataHora: -1 }).lean();

  // Conta os pedidos pendentes de todas as boleias numa só consulta
  const pendentes = await Reserva.aggregate([
    { $match: { boleia: { $in: boleias.map((b) => b._id) }, estado: 'pendente' } },
    { $group: { _id: '$boleia', total: { $sum: 1 } } },
  ]);
  const porBoleia = new Map(pendentes.map((p) => [String(p._id), p.total]));

  res.json(boleias.map((b) => ({ ...b, pedidosPendentes: porBoleia.get(String(b._id)) || 0 })));
});

// PATCH /api/boleias/:id  (só o condutor, só boleias ativas)
// Se mudar o total de lugares, os lugares livres acompanham, sem tirar lugar a quem já foi aceite.
const editarBoleia = asyncHandler(async (req, res) => {
  const boleia = await carregarMinhaBoleia(req, res);
  if (!boleia) return;
  if (boleia.estado !== 'ativa') {
    return res.status(400).json({ error: `Não é possível editar uma boleia ${boleia.estado}` });
  }

  const dados = escolherCampos(req.body);
  const erro = validarOferta(
    { ...dados, origem: dados.origem || boleia.origem, destino: dados.destino || boleia.destino },
    { parcial: true }
  );
  if (erro) return res.status(400).json({ error: erro });

  let atual = boleia;
  if (dados.lugaresTotal !== undefined) {
    const novoTotal = Number(dados.lugaresTotal);
    if (!Number.isInteger(novoTotal) || novoTotal < 1 || novoTotal > 8) {
      return res.status(400).json({ error: 'O número de lugares tem de ser entre 1 e 8' });
    }
    // Total e livres mudam juntos numa operação atómica. A condição impede que um
    // "aceitar" ao mesmo tempo deixe os lugares livres negativos.
    const diferenca = novoTotal - boleia.lugaresTotal;
    atual = await Boleia.findOneAndUpdate(
      { _id: boleia._id, estado: 'ativa', lugaresLivres: { $gte: -diferenca } },
      { $inc: { lugaresTotal: diferenca, lugaresLivres: diferenca } },
      { new: true }
    );
    if (!atual) {
      const ocupados = boleia.lugaresTotal - boleia.lugaresLivres;
      return res.status(409).json({ error: `Já tens ${ocupados} lugar(es) ocupado(s), não podes baixar para ${novoTotal}` });
    }
    delete dados.lugaresTotal;
  }

  Object.assign(atual, dados);
  if (dados.origem && !dados.origem.hora) atual.origem.hora = atual.dataHora;
  await atual.save();
  res.json(atual);
});

// PATCH /api/boleias/:id/cancelar  (só o condutor)
// A boleia deixa de aparecer nas pesquisas e os pedidos pendentes/aceites são cancelados.
const cancelarBoleia = asyncHandler(async (req, res) => {
  const boleia = await carregarMinhaBoleia(req, res);
  if (!boleia) return;
  if (boleia.estado !== 'ativa') {
    return res.status(400).json({ error: `A boleia já está ${boleia.estado}` });
  }

  boleia.estado = 'cancelada';
  await boleia.save();
  // Quem tinha lugar ou pedido tem de saber (antes de as reservas mudarem de estado)
  const afetados = await Reserva.find({ boleia: boleia._id, estado: { $in: ['pendente', 'aceite'] } }).distinct('passageiro');
  const { modifiedCount } = await Reserva.updateMany(
    { boleia: boleia._id, estado: { $in: ['pendente', 'aceite'] } },
    { estado: 'cancelada' }
  );

  await Promise.all(
    afetados.map((passageiro) =>
      notificar(passageiro, {
        tipo: 'boleia-cancelada',
        texto: `${req.user.nome} cancelou a boleia ${descreverBoleia(boleia)}. Procura outra boleia.`,
        link: 'index.html',
        boleia: boleia._id,
      })
    )
  );

  res.json({ boleia, reservasCanceladas: modifiedCount });
});

// PATCH /api/boleias/:id/concluir  (só o condutor, depois da hora de partida)
// Marca a viagem como feita: a partir daqui condutor e passageiros podem avaliar-se.
const concluirBoleia = asyncHandler(async (req, res) => {
  const boleia = await carregarMinhaBoleia(req, res);
  if (!boleia) return;
  if (boleia.estado !== 'ativa') {
    return res.status(400).json({ error: `A boleia já está ${boleia.estado}` });
  }
  if (boleia.dataHora > new Date()) {
    return res.status(400).json({ error: 'Só podes concluir a boleia depois da hora de partida' });
  }

  boleia.estado = 'concluida';
  await boleia.save();
  // Pedidos que ficaram por responder já não fazem sentido
  await Reserva.updateMany({ boleia: boleia._id, estado: 'pendente' }, { estado: 'rejeitada' });
  await User.updateOne({ _id: boleia.condutor }, { $inc: { boleiasDadas: 1 } });

  // Os passageiros já podem avaliar o condutor
  const passageiros = await Reserva.find({ boleia: boleia._id, estado: 'aceite' }).distinct('passageiro');
  await Promise.all(
    passageiros.map((passageiro) =>
      notificar(passageiro, {
        tipo: 'concluida',
        texto: `A boleia ${descreverBoleia(boleia)} terminou. Já podes avaliar ${req.user.nome}.`,
        link: 'perfil.html#caixa-pendentes',
        boleia: boleia._id,
      })
    )
  );

  res.json(boleia);
});

module.exports = { criarBoleia, minhasBoleias, editarBoleia, cancelarBoleia, concluirBoleia };
