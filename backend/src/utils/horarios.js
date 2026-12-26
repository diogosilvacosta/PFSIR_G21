// Deteta viagens do mesmo utilizador com horários sobrepostos.
// Exemplo: pedir lugar na boleia Famalicão → ESTG das 7h30 às 8h25 e também na
// boleia Barcelos → ESTG das 7h50 às 8h30. Não dá para fazer as duas.
const Boleia = require('../models/Boleia');
const Reserva = require('../models/Reserva');

const MINUTO = 60 * 1000;
const DURACAO_SEM_CHEGADA = 60 * MINUTO; // sem hora de chegada, conta-se 1 hora de viagem
const MARGEM_PESQUISA = 12 * 60 * MINUTO; // só se procuram viagens nas 12 horas à volta

// Da partida à chegada, em milissegundos
const intervalo = (boleia) => {
  const inicio = new Date(boleia.dataHora).getTime();
  const chegada = boleia.destino?.hora ? new Date(boleia.destino.hora).getTime() : NaN;
  const fim = Number.isNaN(chegada) || chegada <= inicio ? inicio + DURACAO_SEM_CHEGADA : chegada;
  return [inicio, fim];
};

// Duas viagens sobrepõem-se se uma começa antes de a outra acabar
const sobrepoem = (a, b) => {
  const [a1, a2] = intervalo(a);
  const [b1, b2] = intervalo(b);
  return a1 < b2 && b1 < a2;
};

// Viagens ativas do utilizador que se sobrepõem à `boleia`:
// - como passageiro: reservas pendentes ou aceites;
// - como condutor: boleias que ele próprio oferece.
// Devolve [{ boleia, papel: 'passageiro' | 'condutor', reserva? }]
const viagensSobrepostas = async (userId, boleia) => {
  const [inicio, fim] = intervalo(boleia);
  const perto = await Boleia.find({
    _id: { $ne: boleia._id },
    estado: 'ativa',
    dataHora: { $gte: new Date(inicio - MARGEM_PESQUISA), $lte: new Date(fim + MARGEM_PESQUISA) },
  });
  const sobrepostas = perto.filter((b) => sobrepoem(b, boleia));
  if (!sobrepostas.length) return [];

  const reservas = await Reserva.find({
    passageiro: userId,
    boleia: { $in: sobrepostas.map((b) => b._id) },
    estado: { $in: ['pendente', 'aceite'] },
  });
  const porBoleia = new Map(reservas.map((r) => [String(r.boleia), r]));

  return sobrepostas
    .map((b) => {
      if (b.condutor.equals(userId)) return { boleia: b, papel: 'condutor' };
      const reserva = porBoleia.get(String(b._id));
      return reserva ? { boleia: b, papel: 'passageiro', reserva } : null;
    })
    .filter(Boolean);
};

module.exports = { intervalo, sobrepoem, viagensSobrepostas };
