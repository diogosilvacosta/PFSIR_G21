// Ajudas para pesquisar texto escrito pelos utilizadores.
// No telemóvel é comum escrever sem acentos ("famalicao"), por isso a pesquisa
// tem de encontrar "Famalicão" na mesma, e vice-versa.

// Letras que podem aparecer com ou sem acento (maiúsculas incluídas)
const VARIANTES = {
  a: 'aáàâãäAÁÀÂÃÄ',
  e: 'eéèêëEÉÈÊË',
  i: 'iíìîïIÍÌÎÏ',
  o: 'oóòôõöOÓÒÔÕÖ',
  u: 'uúùûüUÚÙÛÜ',
  c: 'cçCÇ',
  n: 'nñNÑ',
};

// "Famalicão" → "Famalicao"
const semAcentos = (texto) =>
  String(texto || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

// Escapa caracteres especiais para usar texto do utilizador numa RegExp
// (sem isto, alguém que escreva "(" na pesquisa rebentava a query)
const escapeRegex = (texto) => texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Padrão de RegExp que aceita cada letra com ou sem acento:
// "famalicao" → "f[aá…]m[aá…]l[ií…]c[cç]…"
// Usar sempre com a opção "i" (sem distinguir maiúsculas).
const padraoSemAcentos = (texto) =>
  escapeRegex(semAcentos(texto).toLowerCase()).replace(/[aeioucn]/g, (letra) => `[${VARIANTES[letra]}]`);

module.exports = { semAcentos, escapeRegex, padraoSemAcentos };
