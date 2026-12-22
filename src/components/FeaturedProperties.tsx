import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { supabase } from '../lib/supabase';
import PropertyCardSothebys from './PropertyCardSothebys';
import { motion } from 'framer-motion';
import { aparecer } from '../lib/aparecer';

/**
 * `meio` (só na página /imoveis): uma faixa a meio dos cartões, sem cortar uma linha (documento «Alterações website», I-02).
 * Entra depois da primeira linha: depois do 3.º cartão no computador (3 colunas) e no telemóvel (1 coluna), e depois do 4.º
 * no tablet (2 colunas). Para isso há duas cópias, cada uma visível só nos tamanhos dela (a outra fica com display: none);
 * recebem ids diferentes para o título.
 */
const FeaturedProperties: React.FC<{ meio?: (id: string) => React.ReactNode }> = ({ meio }) => {
  const [properties, setProperties] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { t } = useTranslation();
  const navigate = useNavigate();

  useEffect(() => {
    const TARGET = 6;
    // Escolhas do admin: entram tal como foram escolhidas (mesmo reservadas ou
    // vendidas — o cartão mostra a etiqueta de estado).
    // is_published !== false: um anúncio escondido no admin nunca chega aos
    // destaques, mesmo que continue marcado na aba "Destaques".
    const isImovel = (p: any) =>
      p && p.type !== 'empreendimento' && p.is_published !== false;
    // Preenchimento automático: só imóveis ainda disponíveis.
    const isElegible = (p: any) => isImovel(p) && p.availability_status !== 'vendido';

    const fetchProperties = async () => {
      try {
        // Sem limite na query: a tabela guarda os destaques dos dois grupos
        // (imóveis e empreendimentos). Cortamos só depois de filtrar, senão
        // os empreendimentos podiam ocupar os lugares dos imóveis.
        const { data: featuredData } = await supabase
          .from('featured_properties')
          .select(`property_id, properties (*)`)
          .order('position', { ascending: true });

        const result: any[] = (featuredData || [])
          .map((item: any) => item.properties)
          .filter(isImovel)
          .slice(0, TARGET);

        if (result.length < TARGET) {
          const { data: regularData } = await supabase
            .from('properties')
            .select('*')
            .neq('type', 'empreendimento')
            .eq('is_published', true)
            .order('created_at', { ascending: false })
            .limit(TARGET * 3);

          const existingIds = new Set(result.map((p) => p.id));
          for (const p of regularData || []) {
            if (result.length >= TARGET) break;
            if (isElegible(p) && !existingIds.has(p.id)) {
              existingIds.add(p.id);
              result.push(p);
            }
          }
        }

        setProperties(result.slice(0, TARGET));
      } catch (error) {
        console.error('Erro:', error);
        setProperties([]);
      }
      setLoading(false);
    };

    fetchProperties();
  }, []);

  const ultimo = properties.length - 1;
  const posTelemovelComputador = Math.min(2, ultimo);
  const posTablet = Math.min(3, ultimo);

  return (
    <section className="py-20 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Cabeçalho estilo Sotheby's (22/12: aparece ao deslizar, como em todas as páginas) */}
        <motion.div className="section-heading" {...aparecer()}>
          <h2 className="section-heading__title">{t('comum.imoveisDestaque')}</h2>
          <span className="section-heading__divider" />
          <span className="section-heading__subtitle">{t('comum.imoveisDestaqueSub')}</span>
        </motion.div>

        {loading ? (
          <div className="text-center py-12 text-lg text-gray-500">{t('comum.aCarregarImoveis')}</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {properties.map((property, i) => (
              <React.Fragment key={property.id}>
                {/* invólucro «grid» (o cartão continua a ocupar a altura da fila); os da mesma fila um a seguir ao outro */}
                <motion.div className="grid" {...aparecer((i % 3) * 0.12)}>
                  <PropertyCardSothebys property={property} variant="imovel" />
                </motion.div>
                {meio && i === posTelemovelComputador && (
                  <div className={`col-span-full ${posTelemovelComputador === posTablet ? '' : 'md:hidden lg:block'}`}>{meio('meio-a')}</div>
                )}
                {meio && i === posTablet && posTablet !== posTelemovelComputador && (
                  <div className="col-span-full hidden md:block lg:hidden">{meio('meio-b')}</div>
                )}
              </React.Fragment>
            ))}
          </div>
        )}

        <motion.div className="flex justify-center mt-12" {...aparecer()}>
          <button onClick={() => navigate('/imoveis/lista')} className="btn-outline">
            {t('comum.todosImoveis')}
          </button>
        </motion.div>
      </div>
    </section>
  );
};

export default FeaturedProperties;
