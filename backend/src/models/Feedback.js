// Modelo Feedback: respostas ao questionário de teste da app (Fases 3 e 4 do projeto).
// É ANÓNIMO: não guarda quem respondeu, só o contexto (avaliação por pares ou teste com
// utilizadores), o perfil geral da pessoa e as respostas. Serve de evidência do teste.
const mongoose = require('mongoose');

const TAREFAS = ['procurar', 'reservar', 'oferecer', 'chat', 'mapa'];

const feedbackSchema = new mongoose.Schema(
  {
    contexto: { type: String, enum: ['avaliacao-pares', 'teste-utilizadores'], required: true },
    perfil: { type: String, enum: ['estudante', 'docente', 'funcionario', 'outro'], required: true },
    // Com que frequência faz o percurso até à escola de carro/boleia
    frequencia: { type: String, enum: ['diaria', 'semanal', 'ocasional', 'nunca'], required: true },
    // Tarefas do guia de teste que conseguiu fazer sozinho
    tarefas: [{ type: String, enum: TAREFAS }],
    facilidade: { type: Number, required: true, min: 1, max: 5 }, // 1 = muito difícil, 5 = muito fácil
    utilidade: { type: Number, required: true, min: 1, max: 5 }, // resolve o problema das boleias?
    recomendaria: { type: Number, required: true, min: 0, max: 10 }, // escala NPS
    gostou: { type: String, trim: true, maxlength: 1000 },
    dificuldades: { type: String, trim: true, maxlength: 1000 },
    sugestoes: { type: String, trim: true, maxlength: 1000 },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

module.exports = mongoose.model('Feedback', feedbackSchema);
module.exports.TAREFAS = TAREFAS;
