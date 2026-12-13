// Modelo Boleia: uma viagem oferecida por um condutor
const mongoose = require('mongoose');

// Um ponto do percurso (origem, destino ou paragem intermédia)
const pontoSchema = new mongoose.Schema(
  {
    local: { type: String, required: true, trim: true }, // ex.: "Famalicão"
    detalhe: { type: String, trim: true },                // ex.: "Estação CP"
    hora: { type: Date },                                 // hora prevista neste ponto
  },
  { _id: false }
);

const boleiaSchema = new mongoose.Schema(
  {
    condutor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },

    origem: { type: pontoSchema, required: true },
    destino: { type: pontoSchema, required: true },
    paragens: [pontoSchema],

    // Data e hora de partida (usada nos filtros "Hoje", "Amanhã", ...)
    dataHora: { type: Date, required: true },

    lugaresTotal: { type: Number, required: true, min: 1, max: 8 },
    lugaresLivres: { type: Number, required: true, min: 0 },

    // Contribuição por pessoa, em euros
    preco: { type: Number, required: true, min: 0 },

    viatura: { type: String, trim: true },        // ex.: "Renault Clio"
    preferencias: [{ type: String, trim: true }], // ex.: ["Não fumador"]

    estado: {
      type: String,
      enum: ['ativa', 'cancelada', 'concluida'],
      default: 'ativa',
    },
  },
  { timestamps: true }
);

// Ao criar, os lugares livres começam iguais ao total
boleiaSchema.pre('validate', function (next) {
  if (this.isNew && this.lugaresLivres == null) this.lugaresLivres = this.lugaresTotal;
  next();
});

// Índice para as pesquisas mais comuns (boleias ativas ordenadas por data)
boleiaSchema.index({ estado: 1, dataHora: 1 });

module.exports = mongoose.model('Boleia', boleiaSchema);
