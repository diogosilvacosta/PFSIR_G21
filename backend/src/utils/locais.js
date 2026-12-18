// Coordenadas aproximadas das localidades e escolas do IPVC mais comuns (ecrã 07 - mapa).
// Os locais das boleias são texto livre ("Famalicão - Estação CP", "ESTG - Viana do Castelo"),
// por isso procura-se cada nome conhecido dentro do texto, sem acentos nem maiúsculas.
// A ordem importa: as escolas vêm antes das cidades ("ESTG - Viana" é a ESTG, não Viana).
const LOCAIS = [
  // Escolas do IPVC
  { nome: 'ESTG', procurar: ['estg', 'tecnologia e gestao'], lat: 41.6937, lng: -8.8462, escola: true },
  { nome: 'ESE', procurar: ['ese ', 'escola superior de educacao'], lat: 41.6982, lng: -8.8286, escola: true },
  { nome: 'ESS', procurar: ['ess ', 'escola superior de saude'], lat: 41.699, lng: -8.83, escola: true },
  { nome: 'ESA', procurar: ['esa ', 'refoios', 'escola superior agraria'], lat: 41.7956, lng: -8.545, escola: true },
  { nome: 'ESCE', procurar: ['esce', 'ciencias empresariais'], lat: 42.027, lng: -8.644, escola: true },
  { nome: 'ESDL', procurar: ['esdl', 'desporto e lazer'], lat: 42.11, lng: -8.26, escola: true },
  // Localidades
  { nome: 'Barroselas', procurar: ['barroselas'], lat: 41.643, lng: -8.7 },
  { nome: 'Darque', procurar: ['darque'], lat: 41.6773, lng: -8.825 },
  { nome: 'Viana do Castelo', procurar: ['viana'], lat: 41.6932, lng: -8.8329 },
  { nome: 'Barcelos', procurar: ['barcelos'], lat: 41.5388, lng: -8.6151 },
  { nome: 'Braga', procurar: ['braga'], lat: 41.5454, lng: -8.4265 },
  { nome: 'Famalicão', procurar: ['famalicao'], lat: 41.4077, lng: -8.5198 },
  { nome: 'Ponte de Lima', procurar: ['ponte de lima'], lat: 41.7672, lng: -8.5836 },
  { nome: 'Ponte da Barca', procurar: ['ponte da barca'], lat: 41.8063, lng: -8.4166 },
  { nome: 'Arcos de Valdevez', procurar: ['arcos de valdevez'], lat: 41.8463, lng: -8.4193 },
  { nome: 'Esposende', procurar: ['esposende'], lat: 41.5326, lng: -8.781 },
  { nome: 'Caminha', procurar: ['caminha'], lat: 41.8747, lng: -8.8385 },
  { nome: 'Vila Nova de Cerveira', procurar: ['cerveira'], lat: 41.9405, lng: -8.7448 },
  { nome: 'Valença', procurar: ['valenca'], lat: 42.0281, lng: -8.6421 },
  { nome: 'Monção', procurar: ['moncao'], lat: 42.0784, lng: -8.4818 },
  { nome: 'Melgaço', procurar: ['melgaco'], lat: 42.1137, lng: -8.26 },
  { nome: 'Paredes de Coura', procurar: ['paredes de coura'], lat: 41.9126, lng: -8.5617 },
  { nome: 'Guimarães', procurar: ['guimaraes'], lat: 41.4425, lng: -8.2918 },
  { nome: 'Póvoa de Varzim', procurar: ['povoa de varzim'], lat: 41.3804, lng: -8.7609 },
  { nome: 'Vila do Conde', procurar: ['vila do conde'], lat: 41.3532, lng: -8.7476 },
  { nome: 'Porto', procurar: ['porto'], lat: 41.1579, lng: -8.6291 },
];

// "Famalicão – Estação CP" → "famalicao – estacao cp "
const normalizar = (texto) =>
  `${String(texto || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()} `;

// Devolve o local conhecido que aparece no texto, ou null
const encontrarLocal = (texto) => {
  const t = normalizar(texto);
  return LOCAIS.find((l) => l.procurar.some((p) => t.includes(p))) || null;
};

// Nome para agrupar: o local conhecido ou o texto original arrumado
const nomeDoLocal = (texto) => encontrarLocal(texto)?.nome || String(texto || '').trim();

module.exports = { LOCAIS, encontrarLocal, nomeDoLocal, normalizar };
