import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { supabase } from '../lib/supabase';
import PropertyCardSothebys from './PropertyCardSothebys';
import { motion } from 'framer-motion';
import { aparecer } from '../lib/aparecer';

const FeaturedProperties2: React.FC = () => {
  const [properties, setProperties] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { t } = useTranslation();
  const navigate = useNavigate();

  useEffect(() => {
    const TARGET = 6; // mostrar sempre 6 imóveis em destaque

    // is_published !== false: um anúncio escondido no admin nunca chega aos
    // destaques, mesmo que continue marcado na aba "Destaques".
    const isElegible = (p: any) =>
      p && p.availability_status !== 'vendido' && p.type !== 'empreendimento' && p.is_published !== false;

    const fetchProperties = async () => {
      try {
        // 1) Propriedades marcadas como destaque (curadas no admin).
        //
        // SEM .limit() aqui de propósito: featured_properties guarda os dois
        // grupos (imóveis e empreendimentos) numa única sequência de posições
        // partilhada. Cortar a 6 na query trazia as 6 primeiras posições —
        // que podem ser empreendimentos — e o filtro abaixo deixava-nos com
        // menos de 6 imóveis, obrigando o preenchimento automático a inventar
        // o resto. Cortamos só DEPOIS de filtrar.
        const { data: featuredData } = await supabase
          .from('featured_properties')
          .select(`property_id, properties (*)`)
          .order('position', { ascending: true });

        let result: any[] = (featuredData || [])
          .map((item: any) => item.properties)
          .filter(isElegible)
          .slice(0, TARGET);

        // 2) Se houver menos de 6, completar com os imóveis mais recentes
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

  return (
    <section className="py-20 bg-white">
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
            {/* cada cartão dentro de um invólucro «grid» (o cartão continua a ocupar a altura da fila); os da mesma fila um a seguir ao outro */}
            {properties.map((property, index) => (
              <motion.div key={property.id} className="grid" {...aparecer((index % 3) * 0.12)}>
                <PropertyCardSothebys property={property} variant="imovel" />
              </motion.div>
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

export default FeaturedProperties2;
