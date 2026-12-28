import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { aparecer } from '../lib/aparecer';
import { sendEmail, FormData } from '../utils/emailService';
import { trackEvent } from './Analytics';

// Formulário curto da página Imóveis: painel azul-escuro com o texto à esquerda
// e um cartão claro com os campos essenciais à direita.
// 15/12/2026 (pedido do Carlos: «deixar igual ao restante site», o texto legal estava muito diferente): os tamanhos, a caixa da
// autorização, o texto da autorização e a ligação à Política de privacidade passam a ser os do formulário da /vender e da página
// inicial (VenderForm). Fotografia de fundo coberta de azul-escuro, para o Carlos ver se fica bem.
// Depois, no mesmo dia (pedidos do Carlos): o texto legal curto «Os seus dados serão tratados de acordo com a nossa Política
// de Privacidade.», sai a «Informação adicional» e todos os campos passam a ser obrigatórios.

// fotografia de fundo (só decoração, sem pessoas) e o azul por cima: #0a2d49 = rgb(10,45,73), o azul desta secção
const FOTO_FUNDO = '/fotos/HomePage-foto.webp';
const AZUL_COMPUTADOR =
  'linear-gradient(100deg, rgba(10,45,73,0.97) 0%, rgba(10,45,73,0.9) 40%, rgba(10,45,73,0.7) 72%, rgba(10,45,73,0.55) 100%)';
const AZUL_TELEMOVEL =
  'linear-gradient(180deg, rgba(10,45,73,0.72) 0%, rgba(10,45,73,0.9) 40%, rgba(10,45,73,0.97) 70%, #0a2d49 100%)';

// valor guardado (igual ao do formulário antigo) -> chave de tradução
const TIPOS_IMOVEL: [string, string][] = [
  ['Apartamento', 'formulario.apartamento'],
  ['Moradia', 'formulario.moradia'],
  ['Terreno', 'formulario.terreno'],
  ['Prédio', 'formulario.predio'],
  ['Outros', 'imoveis.contacto.outro']
];

// valor guardado (em português, vai no assunto) -> chave de tradução
const OBJETIVOS: [string, string][] = [
  ['Vender', 'imoveis.contacto.vender'],
  ['Arrendar', 'imoveis.contacto.arrendar'],
  ['Conhecer o valor do imóvel', 'imoveis.contacto.avaliar']
];

const ASSUNTO = 'Posicionamento do imóvel';

// Todos os campos são obrigatórios (pedido do Carlos, 15/12; antes o email, o tipo e o que pretende eram opcionais). A
// «Informação adicional» saiu (15/12): a mensagem segue vazia, como quando não era preenchida. A localização
// (concelho ou freguesia) vai no campo `distrito`, que chega ao email e ao CRM.
// O que a pessoa pretende vai no assunto ("Posicionamento do imóvel · Vender").
const VAZIO: FormData = {
  nome: '',
  telemovel: '',
  email: '',
  distrito: '',
  escolha_imovel: '',
  assunto: ASSUNTO,
  mensagem: '',
  page: 'imoveis'
};

const labelClass = 'block text-[12px] font-semibold uppercase tracking-[0.06em] text-[#50626f]';
const fieldBase =
  'w-full min-h-[50px] rounded-[10px] border border-[#d8e0e5] bg-white px-3.5 py-3 placeholder-[#8b979e] ' +
  'transition-[border-color,box-shadow] duration-200 focus:outline-none focus:border-[#479fd0] focus:ring-[3px] focus:ring-[#479fd0]/[0.12]';
const fieldClass = `${fieldBase} text-[#102535]`;
const selectClass = (vazio: boolean) => `${fieldBase} ${vazio ? 'text-[#8b979e]' : 'text-[#102535]'}`;

const ImoveisContactForm: React.FC = () => {
  const { t } = useTranslation();
  const [formData, setFormData] = useState<FormData>(VAZIO);
  const [objetivo, setObjetivo] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'success' | 'error'>('idle');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    setIsSubmitting(true);
    setSubmitStatus('idle');

    try {
      const assunto = objetivo ? `${ASSUNTO} · ${objetivo}` : ASSUNTO;
      const success = await sendEmail({ ...formData, assunto });
      if (success) {
        // Medição (28/12; só para quem aceitou os cookies): conta com os pedidos da /vender e da página inicial, que no CRM
        // vão para o mesmo sítio (Estudos de Mercado). Só o que a pessoa escolheu, nunca os dados dela
        trackEvent('pedido_estudo_mercado', { origem: 'site', formulario: 'imoveis', objetivo: objetivo || 'nao_indicado' });
        setSubmitStatus('success');
        setFormData(VAZIO);
        setObjetivo('');
        form.reset(); // limpa a caixa de consentimento
      } else {
        setSubmitStatus('error');
      }
    } catch (error) {
      console.error('Erro ao enviar formulário:', error);
      setSubmitStatus('error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section
      className="relative isolate overflow-hidden w-full bg-[#0a2d49] text-white px-3.5 py-[50px] min-[651px]:px-8 min-[651px]:py-[70px] antialiased"
      aria-labelledby="imoveis-contacto-titulo"
    >
      {/* fotografia de fundo: só decoração (sem texto alternativo), só se descarrega quando está perto do ecrã */}
      <img
        src={FOTO_FUNDO}
        alt=""
        aria-hidden="true"
        loading="lazy"
        decoding="async"
        className="absolute inset-0 -z-20 h-full w-full object-cover object-center"
      />
      <span aria-hidden="true" className="absolute inset-0 -z-10 min-[1001px]:hidden" style={{ backgroundImage: AZUL_TELEMOVEL }} />
      <span aria-hidden="true" className="absolute inset-0 -z-10 hidden min-[1001px]:block" style={{ backgroundImage: AZUL_COMPUTADOR }} />
      <div className="mx-auto w-full max-w-[760px] grid grid-cols-1 gap-[46px] items-center min-[1001px]:max-w-[1240px] min-[1001px]:grid-cols-[minmax(0,1fr)_minmax(580px,1.5fr)] min-[1001px]:gap-[64px]">
        {/* 22/12: o texto e o formulário aparecem ao deslizar, um a seguir ao outro */}
        <motion.div className="max-w-[680px] min-[1001px]:max-w-[520px]" {...aparecer()}>
          <p className="mb-[21px] text-[11px] font-bold uppercase tracking-[0.16em] text-[#83c9ed]">
            {t('imoveis.contacto.etiqueta')}
          </p>
          <h2
            id="imoveis-contacto-titulo"
            className="mb-[25px] text-[39px] min-[651px]:text-[50px] min-[1001px]:text-[clamp(43px,3.75vw,54px)] font-semibold leading-[1.08] tracking-[-0.04em] [text-wrap:balance]"
          >
            {t('imoveis.contacto.titulo')}
          </h2>
          <p className="max-w-[680px] min-[1001px]:max-w-[470px] text-sm leading-[1.75] text-white/70">
            {t('imoveis.contacto.texto')}
          </p>
        </motion.div>

        <motion.form
          {...aparecer(0.12)}
          onSubmit={handleSubmit}
          className="rounded-[18px] min-[651px]:rounded-[22px] border border-white/45 bg-[#fbfbfa] px-[19px] pt-[26px] pb-6 min-[651px]:px-[38px] min-[1001px]:px-[32px] min-[651px]:pt-[35px] min-[651px]:pb-[34px] text-[#102535]"
        >
          <div className="mb-[25px] border-b border-[#e3e8eb] pb-[19px]">
            <h3 className="mb-1 text-xl font-bold tracking-[-0.02em] text-[#0a2d49]">
              {t('imoveis.contacto.cartaoTitulo')}
            </h3>
            <p className="text-[13px] text-[#697a86]">{t('imoveis.contacto.obrigatorios')}</p>
          </div>

          <div data-nosnippet className="grid grid-cols-1 min-[651px]:grid-cols-2 gap-x-[18px] gap-y-[17px]">
            <div className="flex flex-col gap-[7px]">
              <label htmlFor="ic-nome" className={labelClass}>{t('imoveis.contacto.nome')} *</label>
              <input
                id="ic-nome"
                type="text"
                name="nome"
                autoComplete="name"
                value={formData.nome}
                onChange={handleChange}
                placeholder={t('imoveis.contacto.nomePlaceholder')}
                required
                className={fieldClass}
              />
            </div>

            <div className="flex flex-col gap-[7px]">
              <label htmlFor="ic-telefone" className={labelClass}>{t('imoveis.contacto.telefone')} *</label>
              <input
                id="ic-telefone"
                type="tel"
                name="telemovel"
                autoComplete="tel"
                inputMode="tel"
                minLength={9}
                value={formData.telemovel}
                onChange={handleChange}
                placeholder="910 000 000"
                required
                className={fieldClass}
              />
            </div>

            <div className="flex flex-col gap-[7px]">
              <label htmlFor="ic-email" className={labelClass}>{t('imoveis.contacto.email')} *</label>
              <input
                id="ic-email"
                type="email"
                name="email"
                autoComplete="email"
                value={formData.email}
                onChange={handleChange}
                placeholder={t('imoveis.contacto.emailPlaceholder')}
                required
                className={fieldClass}
              />
            </div>

            <div className="flex flex-col gap-[7px]">
              <label htmlFor="ic-localizacao" className={labelClass}>{t('imoveis.contacto.localizacao')} *</label>
              <input
                id="ic-localizacao"
                type="text"
                name="distrito"
                autoComplete="address-level2"
                value={formData.distrito}
                onChange={handleChange}
                placeholder={t('imoveis.contacto.localizacaoPlaceholder')}
                required
                className={fieldClass}
              />
            </div>

            <div className="flex flex-col gap-[7px]">
              <label htmlFor="ic-tipo" className={labelClass}>{t('imoveis.contacto.tipoImovel')} *</label>
              {/* Sem escolha, o select mostra "Selecione" esbatido, como um placeholder */}
              <select
                id="ic-tipo"
                name="escolha_imovel"
                value={formData.escolha_imovel}
                onChange={handleChange}
                required
                className={selectClass(!formData.escolha_imovel)}
              >
                <option value="">{t('imoveis.contacto.selecione')}</option>
                {TIPOS_IMOVEL.map(([valor, chave]) => (
                  <option key={valor} value={valor} className="text-[#102535]">{t(chave)}</option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-[7px]">
              <label htmlFor="ic-objetivo" className={labelClass}>{t('imoveis.contacto.pretende')} *</label>
              <select
                id="ic-objetivo"
                name="objetivo"
                value={objetivo}
                onChange={e => setObjetivo(e.target.value)}
                required
                className={selectClass(!objetivo)}
              >
                <option value="">{t('imoveis.contacto.selecione')}</option>
                {OBJETIVOS.map(([valor, chave]) => (
                  <option key={valor} value={valor} className="text-[#102535]">{t(chave)}</option>
                ))}
              </select>
            </div>

          </div>

          {/* como na imagem do Carlos (15/12): à esquerda a autorização e o texto legal, cada um numa linha no computador, e à
              direita o botão de cantos pouco redondos; no telemóvel fica tudo empilhado. Para caberem, o cartão ficou mais largo
              (colunas 1/1.5, intervalo 64 px, margem lateral 32 px; com 1fr à esquerda o título fica com todo o espaço que sobra) e o título passou de 58 para 54 px no máximo */}
          <div data-nosnippet className="mt-[18px] flex flex-col items-stretch gap-6 min-[651px]:flex-row min-[651px]:items-center min-[651px]:justify-between min-[651px]:gap-4">
            <div className="min-w-0 flex-1">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  name="privacy_consent"
                  required
                  className="mt-[3px] h-[18px] w-[18px] min-w-[18px] accent-[#0a2d49]"
                />
                <span className="text-[14px] leading-[1.5] text-[#243b4c]">
                  {t('pedidoVenda.autorizaContacto')}
                </span>
              </label>
              <p className="mt-2 text-[12px] leading-[1.6] text-[#697a86]">
                {t('imoveis.contacto.legal')}{' '}
                {/* a ligação nunca se parte em duas linhas (como na /vender) */}
                <Link to="/politica-privacidade" className="whitespace-nowrap font-medium text-[#243b4c] underline underline-offset-2">
                  {t('imoveis.contacto.legalLigacao')}
                </Link>.
              </p>

              <div aria-live="polite">
                {submitStatus === 'success' && (
                  <p className="mt-3 rounded-lg border border-green-300 bg-green-50 p-3 text-sm text-green-800">
                    {t('formulario.sucesso')}
                  </p>
                )}
                {submitStatus === 'error' && (
                  <p className="mt-3 rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800">
                    {t('formulario.erro')}
                  </p>
                )}
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full min-[651px]:w-auto flex-none min-w-[160px] min-h-[52px] rounded-[10px] bg-[#0a2d49] px-6 text-[15px] font-bold text-white transition-[transform,background-color] duration-200 hover:-translate-y-0.5 hover:bg-[#123c5c] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-[#83c9ed]/55 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
            >
              {isSubmitting ? t('imoveis.contacto.aEnviar') : t('imoveis.contacto.enviar')}
            </button>
          </div>
        </motion.form>
      </div>
    </section>
  );
};

export default ImoveisContactForm;
