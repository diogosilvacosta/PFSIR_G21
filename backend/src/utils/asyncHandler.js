// Envolve um controller async para que os erros vão para o middleware de erros
// (evita repetir try/catch em todas as funções)
module.exports = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
