// Variáveis de ambiente para os testes (não usa o .env, para nunca tocar no Atlas)
process.env.JWT_SECRET = 'segredo-so-para-os-testes';
process.env.JWT_EXPIRES_IN = '1h';
process.env.MONGO_URI = '';
