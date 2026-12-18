// Modelo Pesquisa: registo ANÓNIMO de cada pesquisa de boleias (ecrã 07 - mapa de mobilidade).
// Não guarda quem pesquisou, só de onde para onde, para que hora e quantas boleias havia.
// Serve para mostrar à comunidade (e à escola/autarquia) onde falta oferta de transporte.
const mongoose = require('mongoose');

const pesquisaSchema = new mongoose.Schema(
  {
    origem: { type: String, trim: true, maxlength: 80 },
    destino: { type: String, trim: true, maxlength: 80 },
    // Dia pesquisado (se a pessoa escolheu um) e hora a que pesquisou
    dia: { type: String, match: /^\d{4}-\d{2}-\d{2}$/ },
    resultados: { type: Number, required: true, min: 0 },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

pesquisaSchema.index({ createdAt: -1 });

// Apagam-se sozinhas ao fim de 90 dias (índice TTL)
pesquisaSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 90 });

module.exports = mongoose.model('Pesquisa', pesquisaSchema);
