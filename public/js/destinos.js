// Destinos disponíveis: País -> Estado/Região -> Cidade -> palavras-chave da foto de fundo.
// Para adicionar um destino, basta incluir uma linha. Para usar uma foto sua, coloque o
// arquivo em public/img/ e troque as palavras-chave por "img:/img/nome.jpg".
window.DESTINOS = {
  'Brasil': {
    'Pernambuco': { 'Recife': 'recife,brazil', 'Porto de Galinhas': 'porto-de-galinhas,beach,brazil', 'Fernando de Noronha': 'fernando-de-noronha,beach', 'Olinda': 'olinda,brazil' },
    'Bahia': { 'Salvador': 'salvador,bahia,pelourinho', 'Porto Seguro': 'porto-seguro,beach,brazil', 'Morro de São Paulo': 'morro-de-sao-paulo,beach' },
    'Alagoas': { 'Maceió': 'maceio,beach,brazil', 'Maragogi': 'maragogi,beach,brazil' },
    'Ceará': { 'Fortaleza': 'fortaleza,beach,brazil', 'Jericoacoara': 'jericoacoara,dunes' },
    'Rio Grande do Norte': { 'Natal': 'natal,dunes,brazil', 'São Miguel do Gostoso': 'beach,brazil,coast' },
    'Rio de Janeiro': { 'Rio de Janeiro': 'rio-de-janeiro,christ-redeemer', 'Búzios': 'buzios,beach,brazil' },
    'São Paulo': { 'São Paulo': 'sao-paulo,skyline' },
    'Santa Catarina': { 'Florianópolis': 'florianopolis,beach', 'Balneário Camboriú': 'balneario-camboriu,skyline' },
    'Paraná': { 'Foz do Iguaçu': 'iguazu,waterfall' },
    'Amazonas': { 'Manaus': 'manaus,amazon,river' },
    'Distrito Federal': { 'Brasília': 'brasilia,architecture' },
    'Minas Gerais': { 'Ouro Preto': 'ouro-preto,colonial' },
    'Rio Grande do Sul': { 'Gramado': 'gramado,christmas,brazil' },
  },
  'Portugal': {
    'Lisboa': { 'Lisboa': 'lisbon,tram' },
    'Porto': { 'Porto': 'porto,portugal,river' },
    'Algarve': { 'Lagos': 'lagos,algarve,cliffs' },
  },
  'França': { 'Île-de-France': { 'Paris': 'paris,eiffel-tower' } },
  'Itália': {
    'Lácio': { 'Roma': 'rome,colosseum' },
    'Vêneto': { 'Veneza': 'venice,canal' },
    'Toscana': { 'Florença': 'florence,duomo' },
  },
  'Espanha': {
    'Catalunha': { 'Barcelona': 'barcelona,sagrada-familia' },
    'Comunidade de Madri': { 'Madri': 'madrid,plaza' },
  },
  'Reino Unido': { 'Inglaterra': { 'Londres': 'london,big-ben' } },
  'Grécia': { 'Cíclades': { 'Santorini': 'santorini,greece' } },
  'Estados Unidos': {
    'Flórida': { 'Orlando': 'orlando,florida', 'Miami': 'miami,beach' },
    'Nova York': { 'Nova York': 'new-york,skyline' },
    'Califórnia': { 'Los Angeles': 'los-angeles,california', 'San Francisco': 'san-francisco,golden-gate' },
    'Nevada': { 'Las Vegas': 'las-vegas,strip' },
  },
  'México': { 'Quintana Roo': { 'Cancún': 'cancun,beach' } },
  'Argentina': {
    'Buenos Aires': { 'Buenos Aires': 'buenos-aires,obelisco' },
    'Río Negro': { 'Bariloche': 'bariloche,lake,mountains' },
  },
  'Chile': { 'Região Metropolitana': { 'Santiago': 'santiago,chile,andes' } },
  'Emirados Árabes Unidos': { 'Dubai': { 'Dubai': 'dubai,skyline' } },
  'Japão': { 'Tóquio': { 'Tóquio': 'tokyo,skyline' } },
};
