// Atualiza a média e o número de avaliações de um utilizador a partir das avaliações guardadas.
// Calcular sempre a partir da coleção (em vez de somar à média antiga) evita que os valores
// fiquem errados se uma avaliação for apagada ou se houver dois pedidos ao mesmo tempo.
const mongoose = require('mongoose');
const Avaliacao = require('../models/Avaliacao');
const User = require('../models/User');

const recalcularMedia = async (userId) => {
  const id = new mongoose.Types.ObjectId(String(userId));
  const [stats] = await Avaliacao.aggregate([
    { $match: { avaliado: id } },
    { $group: { _id: null, media: { $avg: '$estrelas' }, total: { $sum: 1 } } },
  ]);

  const avaliacaoMedia = stats ? Math.round(stats.media * 10) / 10 : 0;
  const totalAvaliacoes = stats ? stats.total : 0;
  await User.updateOne({ _id: id }, { avaliacaoMedia, totalAvaliacoes });
  return { avaliacaoMedia, totalAvaliacoes };
};

module.exports = recalcularMedia;
