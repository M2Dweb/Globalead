/**
 * Distrito, concelho e freguesia de cada imóvel, para a pesquisa por localização (barra da página inicial e listagem).
 *
 * Os imóveis só têm um campo de localização, escrito à mão («Matosinhos», «Vila das Aves», «Moreira, Maia»): quase sempre o
 * concelho, às vezes a freguesia. O distrito sai desta tabela (os 278 concelhos do continente). Se um dia os imóveis tiverem
 * os campos próprios (district, concelho, freguesia), são esses que contam.
 */
const CONCELHOS_POR_DISTRITO: Record<string, string> = {
  Aveiro:
    'Águeda|Albergaria-a-Velha|Anadia|Arouca|Aveiro|Castelo de Paiva|Espinho|Estarreja|Ílhavo|Mealhada|Murtosa|Oliveira de Azeméis|' +
    'Oliveira do Bairro|Ovar|Santa Maria da Feira|São João da Madeira|Sever do Vouga|Vagos|Vale de Cambra',
  Beja:
    'Aljustrel|Almodôvar|Alvito|Barrancos|Beja|Castro Verde|Cuba|Ferreira do Alentejo|Mértola|Moura|Odemira|Ourique|Serpa|Vidigueira',
  Braga:
    'Amares|Barcelos|Braga|Cabeceiras de Basto|Celorico de Basto|Esposende|Fafe|Guimarães|Póvoa de Lanhoso|Terras de Bouro|' +
    'Vieira do Minho|Vila Nova de Famalicão|Vila Verde|Vizela',
  Bragança:
    'Alfândega da Fé|Bragança|Carrazeda de Ansiães|Freixo de Espada à Cinta|Macedo de Cavaleiros|Miranda do Douro|Mirandela|' +
    'Mogadouro|Torre de Moncorvo|Vila Flor|Vimioso|Vinhais',
  'Castelo Branco':
    'Belmonte|Castelo Branco|Covilhã|Fundão|Idanha-a-Nova|Oleiros|Penamacor|Proença-a-Nova|Sertã|Vila de Rei|Vila Velha de Ródão',
  Coimbra:
    'Arganil|Cantanhede|Coimbra|Condeixa-a-Nova|Figueira da Foz|Góis|Lousã|Mira|Miranda do Corvo|Montemor-o-Velho|' +
    'Oliveira do Hospital|Pampilhosa da Serra|Penacova|Penela|Soure|Tábua|Vila Nova de Poiares',
  Évora:
    'Alandroal|Arraiolos|Borba|Estremoz|Évora|Montemor-o-Novo|Mora|Mourão|Portel|Redondo|Reguengos de Monsaraz|Vendas Novas|' +
    'Viana do Alentejo|Vila Viçosa',
  Faro:
    'Albufeira|Alcoutim|Aljezur|Castro Marim|Faro|Lagoa|Lagos|Loulé|Monchique|Olhão|Portimão|São Brás de Alportel|Silves|Tavira|' +
    'Vila do Bispo|Vila Real de Santo António',
  Guarda:
    'Aguiar da Beira|Almeida|Celorico da Beira|Figueira de Castelo Rodrigo|Fornos de Algodres|Gouveia|Guarda|Manteigas|Mêda|' +
    'Pinhel|Sabugal|Seia|Trancoso|Vila Nova de Foz Côa',
  Leiria:
    'Alcobaça|Alvaiázere|Ansião|Batalha|Bombarral|Caldas da Rainha|Castanheira de Pera|Figueiró dos Vinhos|Leiria|Marinha Grande|' +
    'Nazaré|Óbidos|Pedrógão Grande|Peniche|Pombal|Porto de Mós',
  Lisboa:
    'Alenquer|Amadora|Arruda dos Vinhos|Azambuja|Cadaval|Cascais|Lisboa|Loures|Lourinhã|Mafra|Odivelas|Oeiras|Sintra|' +
    'Sobral de Monte Agraço|Torres Vedras|Vila Franca de Xira',
  Portalegre:
    'Alter do Chão|Arronches|Avis|Campo Maior|Castelo de Vide|Crato|Elvas|Fronteira|Gavião|Marvão|Monforte|Nisa|Ponte de Sor|' +
    'Portalegre|Sousel',
  Porto:
    'Amarante|Baião|Felgueiras|Gondomar|Lousada|Maia|Marco de Canaveses|Matosinhos|Paços de Ferreira|Paredes|Penafiel|Porto|' +
    'Póvoa de Varzim|Santo Tirso|Trofa|Valongo|Vila do Conde|Vila Nova de Gaia',
  Santarém:
    'Abrantes|Alcanena|Almeirim|Alpiarça|Benavente|Cartaxo|Chamusca|Constância|Coruche|Entroncamento|Ferreira do Zêzere|Golegã|' +
    'Mação|Ourém|Rio Maior|Salvaterra de Magos|Santarém|Sardoal|Tomar|Torres Novas|Vila Nova da Barquinha',
  Setúbal:
    'Alcácer do Sal|Alcochete|Almada|Barreiro|Grândola|Moita|Montijo|Palmela|Santiago do Cacém|Seixal|Sesimbra|Setúbal|Sines',
  'Viana do Castelo':
    'Arcos de Valdevez|Caminha|Melgaço|Monção|Paredes de Coura|Ponte da Barca|Ponte de Lima|Valença|Viana do Castelo|' +
    'Vila Nova de Cerveira',
  'Vila Real':
    'Alijó|Boticas|Chaves|Mesão Frio|Mondim de Basto|Montalegre|Murça|Peso da Régua|Ribeira de Pena|Sabrosa|' +
    'Santa Marta de Penaguião|Valpaços|Vila Pouca de Aguiar|Vila Real',
  Viseu:
    'Armamar|Carregal do Sal|Castro Daire|Cinfães|Lamego|Mangualde|Moimenta da Beira|Mortágua|Nelas|Oliveira de Frades|' +
    'Penalva do Castelo|Penedono|Resende|Santa Comba Dão|São João da Pesqueira|São Pedro do Sul|Sátão|Sernancelhe|Tabuaço|Tarouca|' +
    'Tondela|Vila Nova de Paiva|Viseu|Vouzela'
};

/** Os distritos do filtro «Distrito» (a mesma lista em todo o lado). */
export const DISTRITOS = Object.keys(CONCELHOS_POR_DISTRITO);

/** Sem acentos, maiúsculas nem espaços a mais: «Vila  das Aves» e «vila das aves» são o mesmo sítio. */
export const semAcentos = (v: unknown): string =>
  String(v ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

// concelho (sem acentos) → { concelho, distrito }
const CONCELHOS = new Map<string, { concelho: string; distrito: string }>();
for (const [distrito, nomes] of Object.entries(CONCELHOS_POR_DISTRITO)) {
  for (const concelho of nomes.split('|')) CONCELHOS.set(semAcentos(concelho), { concelho, distrito });
}

// as freguesias que já apareceram sozinhas no campo da localização (sem o concelho ao lado)
const CONCELHO_DA_FREGUESIA: Record<string, string> = { 'vila das aves': 'Santo Tirso', vilamoura: 'Loulé' };

/** O distrito com este nome, escrito como no filtro (ou '' se não for um distrito). */
export const distritoComNome = (nome: unknown): string => {
  const n = semAcentos(nome);
  return DISTRITOS.find(d => semAcentos(d) === n) || '';
};

export type LocalDoImovel = { distrito: string; concelho: string; freguesia: string };

export function localDoImovel(imovel: { location?: unknown; district?: unknown; concelho?: unknown; freguesia?: unknown }): LocalDoImovel {
  // «Moreira, Maia» → as partes; a última que for um concelho é o concelho, o resto é a freguesia
  const partes = String(imovel.location ?? '').split(/[,;/|()·]| [-–—] /).map(p => p.trim()).filter(Boolean);
  let concelho = String(imovel.concelho ?? '').trim();
  let freguesia = String(imovel.freguesia ?? '').trim();
  if (!concelho) {
    for (let i = partes.length - 1; i >= 0 && !concelho; i--) {
      const c = CONCELHOS.get(semAcentos(partes[i]));
      if (c) { concelho = c.concelho; partes.splice(i, 1); }
    }
  }
  if (!freguesia) freguesia = partes.find(p => semAcentos(p) !== semAcentos(concelho)) || '';
  if (!concelho && freguesia) concelho = CONCELHO_DA_FREGUESIA[semAcentos(freguesia)] || '';
  const distrito = distritoComNome(imovel.district) || CONCELHOS.get(semAcentos(concelho))?.distrito || '';
  return { distrito, concelho, freguesia };
}

/** Os locais onde há imóveis publicados, para as sugestões da barra de pesquisa (atualizam-se sozinhas com os imóveis). */
export type Local = { nome: string; tipo: 'distrito' | 'concelho' | 'freguesia'; dentroDe: string };
export function locaisDosImoveis(imoveis: Parameters<typeof localDoImovel>[0][]): Local[] {
  const vistos = new Map<string, Local>();
  const juntar = (nome: string, tipo: Local['tipo'], dentroDe: string) => {
    const chave = `${tipo}:${semAcentos(nome)}`;
    if (nome && !vistos.has(chave)) vistos.set(chave, { nome, tipo, dentroDe });
  };
  for (const imovel of imoveis) {
    const l = localDoImovel(imovel);
    juntar(l.distrito, 'distrito', '');
    juntar(l.concelho, 'concelho', l.distrito);
    juntar(l.freguesia, 'freguesia', l.concelho);
  }
  return [...vistos.values()].sort((a, b) => a.nome.localeCompare(b.nome, 'pt'));
}
