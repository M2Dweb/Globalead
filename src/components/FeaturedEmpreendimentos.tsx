import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { supabase } from '../lib/supabase';
import PropertyCardSothebys from './PropertyCardSothebys';
import { motion } from 'framer-motion';
import { aparecer } from '../lib/aparecer';

const FeaturedEmpreendimentos: React.FC = () => {
  const [empreendimentos, setEmpreendimentos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { t } = useTranslation();
  const navigate = useNavigate();

  useEffect(() => {
    const TARGET = 4;
    // is_published !== false: um anúncio escondido no admin nunca chega aos
    // destaques, mesmo que continue marcado na aba "Destaques".
    const isEmpreendimento = (p: any) =>
      p && p.type === 'empreendimento' && p.is_published !== false;

    const fetchEmpreendimentos = async () => {
      try {
        // 1. Empreendimentos escolhidos no admin (aba "Destaques"), pela ordem definida.
        const { data: featuredData } = await supabase
          .from('featured_properties')
          .select(`property_id, properties (*)`)
          .order('position', { ascending: true });

        const result: any[] = (featuredData || [])
          .map((item: any) => item.properties)
          .filter(isEmpreendimento)
          .slice(0, TARGET);

        // 2. Se faltarem, completa com os mais recentes ainda disponíveis.
        if (result.length < TARGET) {
          const { data: regularData } = await supabase
            .from('properties')
            .select('*')
            .eq('type', 'empreendimento')
            .eq('is_published', true)
            .order('created_at', { ascending: false })
            .limit(TARGET * 3);

          const existingIds = new Set(result.map((p) => p.id));
          for (const p of regularData || []) {
            if (result.length >= TARGET) break;
            if (!existingIds.has(p.id) && p.availability_status !== 'vendido') {
              existingIds.add(p.id);
              result.push(p);
            }
          }
        }

        setEmpreendimentos(result.slice(0, TARGET));
      } catch (error) {
        console.error('Erro ao carregar empreendimentos:', error);
        setEmpreendimentos([]);
      }
      setLoading(false);
    };

    fetchEmpreendimentos();
  }, []);

  // Não mostra a secção se não houver empreendimentos
  if (!loading && empreendimentos.length === 0) return null;

  return (
    <section className="py-20 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Cabeçalho estilo Sotheby's (22/12: aparece ao deslizar, como em todas as páginas) */}
        <motion.div className="section-heading" {...aparecer()}>
          <h2 className="section-heading__title">{t('comum.empreendimentosDestaque')}</h2>
          <span className="section-heading__divider" />
          <span className="section-heading__subtitle">{t('comum.empreendimentosDestaqueSub')}</span>
        </motion.div>

        {loading ? (
          <div className="text-center py-12 text-lg text-gray-500">{t('comum.aCarregarEmpreendimentos')}</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* cada cartão dentro de um invólucro «grid» (o cartão continua a ocupar a altura da fila); os da mesma fila um a seguir ao outro */}
            {empreendimentos.map((property, index) => (
              <motion.div key={property.id} className="grid" {...aparecer((index % 2) * 0.12)}>
                <PropertyCardSothebys property={property} variant="empreendimento" />
              </motion.div>
            ))}
          </div>
        )}

        <motion.div className="flex justify-center mt-12" {...aparecer()}>
          <button
            onClick={() => navigate('/imoveis/lista?tipo=empreendimento')}
            className="btn-outline"
          >
            Todos os empreendimentos
          </button>
        </motion.div>
      </div>
    </section>
  );
};

export default FeaturedEmpreendimentos;
