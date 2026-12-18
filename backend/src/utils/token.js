// Criar e validar os tokens JWT (usados na API e, mais tarde, no Socket.IO)
const jwt = require('jsonwebtoken');

const segredo = () => {
  const s = process.env.JWT_SECRET;
  if (!s) throw new Error('Falta o JWT_SECRET no .env');
  return s;
};

// O token só leva o id do utilizador; o resto vem da base de dados
const criarToken = (userId) =>
  jwt.sign({ id: String(userId) }, segredo(), { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });

// Devolve o id do utilizador ou lança erro se o token for inválido ou tiver expirado
const lerToken = (token) => jwt.verify(token, segredo()).id;

module.exports = { criarToken, lerToken };
