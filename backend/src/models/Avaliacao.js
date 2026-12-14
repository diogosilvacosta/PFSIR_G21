// Modelo Avaliacao: depois de uma boleia concluída, condutor e passageiros avaliam-se uns aos outros
const mongoose = require('mongoose');

const avaliacaoSchema = new mongoose.Schema(
  {
    boleia: { type: mongoose.Schema.Types.ObjectId, ref: 'Boleia', required: true },
    autor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    avaliado: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },

    // Papel que o AVALIADO teve nesta boleia (para o perfil separar "como condutor" e "como passageiro")
    papel: { type: String, enum: ['condutor', 'passageiro'], required: true },

    estrelas: { type: Number, required: true, min: 1, max: 5 },
    comentario: { type: String, trim: true, maxlength: 300 },
  },
  { timestamps: true }
);

// Cada pessoa só avalia outra uma vez por boleia
avaliacaoSchema.index({ boleia: 1, autor: 1, avaliado: 1 }, { unique: true });

// Para listar depressa as avaliações recebidas por um utilizador (página de perfil)
avaliacaoSchema.index({ avaliado: 1, createdAt: -1 });

module.exports = mongoose.model('Avaliacao', avaliacaoSchema);
