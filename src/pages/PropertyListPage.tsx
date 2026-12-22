import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion, MotionConfig } from 'framer-motion';
import { aparecer } from '../lib/aparecer';
import { supabase } from '../lib/supabase';
import FilterDropdown from '../components/FilterDropdown';
import PropertyCardSothebys from '../components/PropertyCardSothebys';
import NewsletterBanner from '../components/NewsletterBanner';
import { useTranslatedRow } from '../lib/translations';
import { escreverFiltros, lerFiltros, PRECO_MAX, PRECO_MIN, temQuartos } from '../lib/filtrosImoveis';
import { localDoImovel, semAcentos } from '../lib/locais';

const PropertyListPage: React.FC = () => {
  const { t } = useTranslation();
  // A pesquisa corre sobre o título no idioma da página: quem procura
  // "sea view" em /en tem de encontrar o anúncio pela versão inglesa.
  const tRow = useTranslatedRow();
  // Os filtros que vêm no endereço (a pesquisa da página inicial, uma ligação partilhada, ?tipo=empreendimento…)
  const [searchParams, setSearchParams] = useSearchParams();
  const [iniciais] = useState(() => lerFiltros(searchParams));
  const [searchTerm, setSearchTerm] = useState(iniciais.local);
  const [selectedType, setSelectedType] = useState(iniciais.tipo);
  const [priceRange, setPriceRange] = useState<[number, number]>(iniciais.preco);
  const [bedrooms, setBedrooms] = useState(iniciais.quartos);
  const [bathrooms, setBathrooms] = useState('all');
  const [selectedDistrict, setSelectedDistrict] = useState(iniciais.distrito);
  const [selectedState, setSelectedState] = useState('all');
  const [selectedFeatures, setSelectedFeatures] = useState<string[]>([]);
  const [energyClass, setEnergyClass] = useState('all');
  const [areaRange, setAreaRange] = useState<[number, number]>([0, 2000]);
  const [properties, setProperties] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [propertiesPerPage] = useState(9);
  const [sortBy, setSortBy] = useState('newest');

  // O endereço acompanha os filtros: cada mudança fica lá (com uma pequena espera, porque a barra do preço muda muitas vezes
  // seguidas) e um endereço novo (o menu, o botão «voltar») muda os filtros. «escrito»: o que esta página lá pôs, para não o
  // ler de volta enquanto a pessoa ainda está a escrever.
  const escrito = useRef(searchParams.toString());
  useEffect(() => {
    if (searchParams.toString() === escrito.current) return;
    escrito.current = searchParams.toString();
    const f = lerFiltros(searchParams);
    setSearchTerm(f.local);
    setSelectedType(f.tipo);
    setSelectedDistrict(f.distrito);
    setBedrooms(f.quartos);
    setPriceRange(f.preco);
  }, [searchParams]);
  useEffect(() => {
    const espera = window.setTimeout(() => {
      const novo = escreverFiltros(
        { local: searchTerm, distrito: selectedDistrict, tipo: selectedType, quartos: bedrooms, preco: priceRange },
        new URLSearchParams(window.location.search)
      );
      if (novo.toString() === new URLSearchParams(window.location.search).toString()) return;
      escrito.current = novo.toString();
      setSearchParams(novo, { replace: true });
    }, 350);
    return () => window.clearTimeout(espera);
  }, [searchTerm, selectedType, selectedDistrict, bedrooms, priceRange, setSearchParams]);

  useEffect(() => {
    const fetchProperties = async () => {
      try {
        // Vendidos e reservados continuam no catálogo — ficam identificados
        // com a etiqueta de estado no cartão (ver PropertyCardSothebys).
        const { data, error } = await supabase
          .from('properties')
          .select('*')
          .eq('is_published', true)
          .order('created_at', { ascending: false });

        if (error) {
          console.error('Erro ao carregar propriedades:', error);
          setProperties([
            {
              id: 1,
              title: "Empreendimento Noval Park",
              description: "Empreendimento completamente murado, em pedra...",
              price: 432600,
              bedrooms: 3,
              bathrooms: 2,
              area: 145,
              location: "Vila Nova de Gaia",
              district: "Porto",
              type: "empreendimento",
              state: "novo",
              features: ["Garagem", "Jardim"],
              energy_class: "A",
              images: ["https://images.pexels.com/photos/106399/pexels-photo-106399.jpeg?auto=compress&cs=tinysrgb&w=800"]
            },
            {
              id: 2,
              title: "Apartamento T2 Moderno",
              description: "Apartamento moderno no centro da cidade",
              price: 280000,
              bedrooms: 2,
              bathrooms: 1,
              area: 85,
              location: "Cedofeita, Porto",
              district: "Porto",
              type: "apartamento",
              state: "usado",
              features: ["Elevador", "Varanda"],
              energy_class: "B",
              images: ["https://images.pexels.com/photos/1643383/pexels-photo-1643383.jpeg?auto=compress&cs=tinysrgb&w=800"]
            }
          ]);
        } else {
          setProperties(data || []);
        }
      } catch (error) {
        console.error('Erro ao carregar propriedades:', error);
        setProperties([]);
      }
      setLoading(false);
    };

    fetchProperties();
  }, []);

  // Reset to first page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedType, priceRange, bedrooms, bathrooms, selectedDistrict, selectedState, selectedFeatures, energyClass, areaRange]);

  // A pesquisa procura no título, na localização, no concelho e na freguesia, com ou sem acentos. Muitos imóveis só têm o
  // concelho na localização e a freguesia na descrição: sem nenhum resultado, procura também aí.
  const termo = semAcentos(searchTerm);
  const naLocalizacao = (property: any) => {
    const { concelho, freguesia } = localDoImovel(property);
    return [tRow(property, 'title'), property.location, concelho, freguesia].some(v => semAcentos(v).includes(termo));
  };
  const naDescricao = (property: any) => semAcentos(tRow(property, 'description')).includes(termo);
  const correspondeAoTexto = !termo ? () => true : properties.some(naLocalizacao) ? naLocalizacao : naDescricao;

  const filteredProperties = properties.filter(property => {
    const matchesSearch = correspondeAoTexto(property);
    const matchesType = selectedType === 'all' || property.type?.toLowerCase() === selectedType.toLowerCase();
    const matchesPrice = !property.price || (property.price >= priceRange[0] && property.price <= priceRange[1]);
    const matchesBedrooms = temQuartos(property, bedrooms);
    const matchesBathrooms = bathrooms === 'all' || !property.bathrooms || property.bathrooms?.toString() === bathrooms || (bathrooms === '4' && property.bathrooms >= 4);
    const matchesDistrict = selectedDistrict === 'all' || localDoImovel(property).distrito === selectedDistrict;
    const matchesState = selectedState === 'all' || property.state?.toLowerCase() === selectedState.toLowerCase();
    const matchesArea = !property.area || (property.area >= areaRange[0] && property.area <= areaRange[1]);
    const matchesEnergyClass = energyClass === 'all' || property.energy_class?.toLowerCase() === energyClass.toLowerCase();
    const matchesFeatures = selectedFeatures.length === 0 ||
      selectedFeatures.every(feature => property.features?.includes(feature));

    return matchesSearch && matchesType && matchesPrice && matchesBedrooms &&
      matchesBathrooms && matchesDistrict && matchesState && matchesArea &&
      matchesEnergyClass && matchesFeatures;
  }).sort((a, b) => {
    switch (sortBy) {
      case 'price-asc':
        return a.price - b.price;
      case 'price-desc':
        return b.price - a.price;
      case 'area-asc':
        return a.area - b.area;
      case 'area-desc':
        return b.area - a.area;
      case 'newest':
      default:
        return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
    }
  });

  // Calculate pagination
  const totalPages = Math.ceil(filteredProperties.length / propertiesPerPage);
  const indexOfLastProperty = currentPage * propertiesPerPage;
  const indexOfFirstProperty = indexOfLastProperty - propertiesPerPage;
  const currentProperties = filteredProperties.slice(indexOfFirstProperty, indexOfLastProperty);

  const paginate = (pageNumber: number) => {
    if (pageNumber >= 1 && pageNumber <= totalPages) {
      setCurrentPage(pageNumber);
      // Scroll to top of properties section
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const clearAllFilters = () => {
    setSearchTerm('');
    setSelectedType('all');
    setPriceRange([PRECO_MIN, PRECO_MAX]);
    setBedrooms('all');
    setBathrooms('all');
    setSelectedDistrict('all');
    setSelectedState('all');
    setSelectedFeatures([]);
    setEnergyClass('all');
    setAreaRange([0, 2000]);
    setCurrentPage(1);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl text-gray-600">{t('comum.aCarregarImoveis')}</div>
      </div>
    );
  }

  // 22/12 (pedido do Carlos: «quero esse efeito em todas as paginas do site»): a contagem e os cartões dos imóveis aparecem ao
  // deslizar, como na /credito (src/lib/aparecer.ts). O topo, os filtros (fixos ao descer) e a paginação ficam parados.
  return (
    <MotionConfig reducedMotion="user">
    <div className="min-h-screen bg-white">
      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-[#0d2233] to-[#79b2e9] text-white py-20">

        {/* Overlay */}
        <div className="absolute inset-0 bg-black opacity-30"></div>

        {/* Content */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="relative text-center z-10">
            <h1 className="text-4xl md:text-5xl font-bold mt-12 ">
              {t('imovel.listaTitulo')}
            </h1>

          </div>
        </div>
      </section>

      {/* Filters Section */}
      <section className="py-8 bg-gray-50">
        <div className="max-w-[1500px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
            {/* Filters Sidebar */}
            <div className="lg:col-span-1">
              <div className="sticky top-24">
                <FilterDropdown
                  searchTerm={searchTerm}
                  setSearchTerm={setSearchTerm}
                  selectedType={selectedType}
                  setSelectedType={setSelectedType}
                  priceRange={priceRange}
                  setPriceRange={setPriceRange}
                  bedrooms={bedrooms}
                  setBedrooms={setBedrooms}
                  bathrooms={bathrooms}
                  setBathrooms={setBathrooms}
                  selectedDistrict={selectedDistrict}
                  setSelectedDistrict={setSelectedDistrict}
                  selectedState={selectedState}
                  setSelectedState={setSelectedState}
                  selectedFeatures={selectedFeatures}
                  setSelectedFeatures={setSelectedFeatures}
                  energyClass={energyClass}
                  setEnergyClass={setEnergyClass}
                  areaRange={areaRange}
                  setAreaRange={setAreaRange}
                  onClearFilters={clearAllFilters}
                />
              </div>
            </div>

            {/* Properties Grid */}
            <div className="lg:col-span-4">
              <motion.div className="flex flex-col md:flex-row md:justify-between md:items-center mb-8" {...aparecer()}>
                <h2 className="text-2xl font-bold text-gray-900 mb-4 md:mb-0">
                  {filteredProperties.length === 1 ? t('imovel.encontradosUm') : t('imovel.encontrados', { n: filteredProperties.length })}
                </h2>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#79b2e9] w-full md:w-auto"
                >
                  <option value="newest">{t('imovel.ordMaisRecentes')}</option>
                  <option value="price-asc">{t('imovel.ordPrecoAsc')}</option>
                  <option value="price-desc">{t('imovel.ordPrecoDesc')}</option>
                  <option value="area-asc">{t('imovel.ordAreaAsc')}</option>
                  <option value="area-desc">{t('imovel.ordAreaDesc')}</option>
                </select>
              </motion.div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {/* cada cartão dentro de um invólucro «grid» (o cartão continua a ocupar a altura da fila); os da mesma fila um a
                    seguir ao outro. Ao mudar os filtros ou de página, os cartões novos aparecem da mesma forma. */}
                {currentProperties.map((property, index) => (
                  <motion.div key={property.id} className="grid" {...aparecer((index % 3) * 0.12)}>
                    <PropertyCardSothebys
                      property={property}
                      variant={property.type === 'empreendimento' ? 'empreendimento' : 'imovel'}
                    />
                  </motion.div>
                ))}
              </div>

              {/* No Results */}
              {currentProperties.length === 0 && filteredProperties.length === 0 && (
                <div className="text-center py-12">
                  <div className="text-gray-500 mb-4">
                    <p className="text-lg">{t('imovel.nenhumEncontrado')}</p>
                    <p className="text-sm">{t('filtros.ajustar')}</p>
                  </div>
                  <button type="button" onClick={clearAllFilters} className="btn-outline rounded-lg">
                    {t('filtros.limparTodos')}
                  </button>
                </div>
              )}

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex justify-center mt-12">
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => paginate(currentPage - 1)}
                      disabled={currentPage === 1}
                      className="p-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <span className="text-gray-600">Anterior</span>
                    </button>

                    {/* Page Numbers */}
                    {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                      let pageNumber;
                      if (totalPages <= 5) {
                        pageNumber = i + 1;
                      } else if (currentPage <= 3) {
                        pageNumber = i + 1;
                      } else if (currentPage >= totalPages - 2) {
                        pageNumber = totalPages - 4 + i;
                      } else {
                        pageNumber = currentPage - 2 + i;
                      }

                      return (
                        <button
                          key={pageNumber}
                          onClick={() => paginate(pageNumber)}
                          className={`px-4 py-2 rounded-lg ${currentPage === pageNumber
                            ? 'bg-[#0d2233] text-white'
                            : 'border border-gray-300 hover:bg-gray-50'
                            }`}
                        >
                          {pageNumber}
                        </button>
                      );
                    })}

                    {totalPages > 5 && currentPage < totalPages - 2 && (
                      <>
                        <span className="px-2 text-gray-500">...</span>
                        <button
                          onClick={() => paginate(totalPages)}
                          className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                        >
                          {totalPages}
                        </button>
                      </>
                    )}

                    <button
                      onClick={() => paginate(currentPage + 1)}
                      disabled={currentPage === totalPages}
                      className="p-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <span className="text-gray-600">Seguinte</span>
                    </button>
                  </div>

                  {/* Page Info */}
                  <div className="mt-4 text-center text-sm text-gray-600">
                    Página {currentPage} de {totalPages} ({filteredProperties.length} imóveis no total)
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Newsletter */}
      <NewsletterBanner source="catalogo" />
    </div>
    </MotionConfig>
  );
};

export default PropertyListPage;