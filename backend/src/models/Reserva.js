// Modelo Reserva: um passageiro pede lugar numa boleia
const mongoose = require('mongoose');

const reservaSchema = new mongoose.Schema(
  {
    boleia: { type: mongoose.Schema.Types.ObjectId, ref: 'Boleia', required: true },
    passageiro: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    lugares: { type: Number, default: 1, min: 1 },
    estado: {
      type: String,
      enum: ['pendente', 'aceite', 'rejeitada', 'cancelada'],
      default: 'pendente',
    },
  },
  { timestamps: true }
);

// Um passageiro só pode ter UMA reserva ativa (pendente ou aceite) por boleia
reservaSchema.index(
  { boleia: 1, passageiro: 1 },
  { unique: true, partialFilterExpression: { estado: { $in: ['pendente', 'aceite'] } } }
);

module.exports = mongoose.model('Reserva', reservaSchema);
