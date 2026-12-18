// Quem faz parte de uma boleia: o condutor e os passageiros com pedido pendente ou aceite.
// Usado no chat (quem pode ler e escrever) e nas notificações.
const Boleia = require('../models/Boleia');
const Reserva = require('../models/Reserva');

const ESTADOS_ATIVOS = ['pendente', 'aceite'];

// Ids (texto) dos participantes de uma boleia (aceita o documento ou o id)
const participantesDaBoleia = async (boleiaOuId) => {
  const boleia = boleiaOuId.condutor ? boleiaOuId : await Boleia.findById(boleiaOuId).select('condutor');
  if (!boleia) return [];
  const reservas = await Reserva.find({ boleia: boleia._id, estado: { $in: ESTADOS_ATIVOS } }).select('passageiro');
  const condutorId = String(boleia.condutor._id || boleia.condutor);
  return [condutorId, ...reservas.map((r) => String(r.passageiro))];
};

const eParticipante = async (boleiaOuId, userId) =>
  (await participantesDaBoleia(boleiaOuId)).includes(String(userId));

module.exports = { participantesDaBoleia, eParticipante };
