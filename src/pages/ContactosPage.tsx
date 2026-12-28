import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { motion, MotionConfig } from 'framer-motion';
import { aparecer } from '../lib/aparecer';
import { sendEmail, FormData } from '../utils/emailService';
import OfficeLocation from '../components/OfficeLocation';
import { ligacaoTelefone, ligacaoWhatsapp } from '../lib/paginaVender';

/*
 * Página /contactos (16/12/2026, pedido do Carlos, com uma imagem de referência):
 * - topo compacto «Como podemos ajudar?» com o vídeo e a fotografia que a página já tinha, cobertos por um gradiente escuro;
 * - «Conte-nos como podemos ajudar»: formulário em duas colunas (nome completo, telefone, email, assunto, como prefere ser
 *   contactado, melhor horário opcional e mensagem), a autorização com a ligação à Política de Privacidade e «Enviar pedido».
 *   O pedido segue para o mesmo sítio e com os mesmos campos de antes (sendEmail, página 'contactos'); o nome completo é
 *   dividido em nome (primeira palavra) e apelido (o resto), como o CRM já recebia;
 * - «Prefere falar diretamente?»: WhatsApp, telefone e email (o número e o email só aparecem ao carregar em «Ver») e o horário;
 * - «Venha conhecer-nos na Trofa» (OfficeLocation): mapa, morada e «Obter direções».
 */

// contactos gerais: os mesmos que esta página já mostrava (não foram copiados para outros sítios)
const TELEFONE = '910 647 620';
const EMAIL = 'geral@globalead.pt';

// gradiente por cima do vídeo: escuro à esquerda (texto) e por cima (cabeçalho transparente), aberto à direita
const GRADIENTE_TOPO =
  'linear-gradient(90deg, rgba(10,30,48,0.88) 0%, rgba(10,30,48,0.62) 42%, rgba(10,30,48,0.18) 100%), ' +
  'linear-gradient(180deg, rgba(10,30,48,0.55) 0px, rgba(10,30,48,0) 160px)';

type Campos = {
  nomeCompleto: string;
  telemovel: string;
  email: string;
  assunto: string;
  meio_contacto: string;
  horario: string;
  mensagem: string;
};
const VAZIO: Campos = { nomeCompleto: '', telemovel: '', email: '', assunto: '', meio_contacto: '', horario: '', mensagem: '' };

// os valores guardados são os de antes (o CRM e os emails já os conhecem); só o texto mostrado vem das traduções.
// 16/12/2026 (Carlos): nada relacionado com energia, seguros, telecomunicações ou alarmes aparece no assunto.
const ASSUNTOS: [string, string][] = [
  ['Esclarecimento de Dúvidas', 'formulario.duvidas'],
  ['Pretendo Comprar um Imóvel', 'formulario.comprar'],
  ['Pretendo Vender um Imóvel', 'formulario.vender'],
  ['Pretendo Arrendar um Imóvel', 'formulario.arrendar'],
  ['Pedido de Simulação para Créditos', 'formulario.simCredito'],
];

const campo =
  'h-[48px] w-full rounded-[8px] border border-[#d3dce3] bg-white px-4 text-[15px] text-[#102535] placeholder:text-[#4a5d6c] transition-colors focus:border-[#1f5d99] focus:outline-none focus:ring-[3px] focus:ring-[#79b2e9]/40';
const rotuloDireto = 'text-[12px] font-semibold uppercase tracking-[0.2em] text-white/75';
const valorDireto =
  'mt-2 inline-flex items-center gap-1.5 text-[20px] font-semibold text-white transition-colors hover:text-[#9fd0f5] md:text-[22px] lg:text-[18px] xl:text-[22px]';
const emailDireto = 'mt-2 inline-block break-all text-[17px] font-semibold text-white transition-colors hover:text-[#9fd0f5]';

const ContactosPage: React.FC = () => {
  const { t } = useTranslation();
  const [v, setV] = useState<Campos>(VAZIO);
  const [aceita, setAceita] = useState(false);
  const [aEnviar, setAEnviar] = useState(false);
  const [estado, setEstado] = useState<'idle' | 'success' | 'error'>('idle');
  const [verTelefone, setVerTelefone] = useState(false);
  const [verEmail, setVerEmail] = useState(false);

  const mudar = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setV(p => ({ ...p, [name]: value }));
  };

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setAEnviar(true);
    setEstado('idle');
    // «Nome completo» → nome (primeira palavra) e apelido (o resto), como o CRM já recebia
    const partes = v.nomeCompleto.trim().split(/\s+/);
    const dados: FormData = {
      nome: partes[0] || '',
      apelido: partes.slice(1).join(' '),
      telemovel: v.telemovel.trim(),
      email: v.email.trim(),
      assunto: v.assunto,
      meio_contacto: v.meio_contacto,
      horario: v.horario.trim(),
      mensagem: v.mensagem.trim(),
      page: 'contactos',
    };
    try {
      if (await sendEmail(dados)) {
        setEstado('success');
        setV(VAZIO);
        setAceita(false);
      } else {
        setEstado('error');
      }
    } catch (erro) {
      console.error('Erro ao enviar formulário:', erro);
      setEstado('error');
    } finally {
      setAEnviar(false);
    }
  };

  const texto = (id: string, nome: keyof Campos, rotulo: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label htmlFor={id} className="sr-only">
        {rotulo}
      </label>
      <input id={id} name={nome} type="text" required value={v[nome]} onChange={mudar} placeholder={rotulo} className={campo} {...extra} />
    </div>
  );

  const lista = (id: string, nome: keyof Campos, rotulo: string, opcoes: [string, string][]) => (
    <div className="relative">
      <label htmlFor={id} className="sr-only">
        {rotulo}
      </label>
      <select
        id={id}
        name={nome}
        required
        value={v[nome]}
        onChange={mudar}
        className={`${campo} cursor-pointer appearance-none pr-11 ${v[nome] ? '' : 'text-[#4a5d6c]'}`}
      >
        <option value="" disabled>
          {rotulo}
        </option>
        {opcoes.map(([valor, mostrado]) => (
          <option key={valor} value={valor} className="text-[#102535]">
            {mostrado}
          </option>
        ))}
      </select>
      <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#243b4c]" />
    </div>
  );

  // 22/12 (pedido do Carlos: «quero esse efeito em todas as paginas do site»): os blocos por baixo do topo aparecem ao deslizar,
  // como na /credito (src/lib/aparecer.ts); o topo fica parado.
  return (
    <MotionConfig reducedMotion="user">
    <div className="min-h-screen bg-white">
      {/* Topo: vídeo e fotografia da página (os de antes) com o gradiente, título e texto */}
      <section className="relative isolate overflow-hidden bg-[#0d2233] text-white" aria-labelledby="contactos-titulo">
        <video
          autoPlay
          muted
          loop
          playsInline
          aria-hidden="true"
          poster="/fotos/ContactosPage-foto.webp"
          className="absolute inset-0 -z-20 h-full w-full object-cover object-[70%_30%]"
        >
          <source src="/videos/ContactosPage-video(1).mp4" type="video/mp4" />
        </video>
        <span aria-hidden="true" className="absolute inset-0 -z-10" style={{ backgroundImage: GRADIENTE_TOPO }} />
        <div className="mx-auto max-w-7xl px-4 pb-14 pt-[132px] sm:px-6 md:pb-16 md:pt-[150px] lg:px-8">
          <h1 id="contactos-titulo" className="text-[36px] font-bold leading-[1.1] tracking-[-0.02em] md:text-[52px]">
            {t('contactos.heroTitulo')}
          </h1>
          <p className="mt-3 max-w-[560px] text-[17px] leading-[1.5] text-white/90 md:text-[20px]">{t('contactos.heroTexto')}</p>
        </div>
      </section>

      {/* Formulário e «Prefere falar diretamente?» */}
      <section className="bg-white pb-14 pt-12 md:pb-16 md:pt-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div {...aparecer()}>
            <h2 id="contactos-form-titulo" className="text-[28px] font-bold leading-tight tracking-[-0.01em] text-[#0d2233] md:text-[34px]">
              {t('contactos.form.titulo')}
            </h2>
            <p className="mt-2 text-[16px] leading-[1.6] text-[#3d5163] md:text-[17px]">{t('contactos.form.texto')}</p>
          </motion.div>

          <motion.form {...aparecer(0.12)} onSubmit={enviar} aria-labelledby="contactos-form-titulo" className="mt-7 grid gap-4 md:grid-cols-2 md:gap-x-6">
            {texto('ct-nome', 'nomeCompleto', t('contactos.form.nomeCompleto'), { autoComplete: 'name' })}
            {texto('ct-telefone', 'telemovel', t('contactos.form.telefone'), { type: 'tel', autoComplete: 'tel', inputMode: 'tel' })}
            {texto('ct-email', 'email', t('contactos.form.email'), { type: 'email', autoComplete: 'email' })}
            {lista('ct-assunto', 'assunto', t('contactos.form.assunto'), ASSUNTOS.map(([valor, chave]) => [valor, t(chave)]))}
            {lista('ct-meio', 'meio_contacto', t('contactos.form.meio'), [
              ['Email', 'Email'],
              ['Telefone', t('formulario.telefone')],
              ['WhatsApp', 'WhatsApp'],
              ['Telegram', 'Telegram'],
              ['Messenger', 'Messenger'],
            ])}
            {texto('ct-horario', 'horario', t('contactos.form.horario'), { required: false })}
            <div className="md:col-span-2">
              <label htmlFor="ct-mensagem" className="sr-only">
                {t('contactos.form.mensagem')}
              </label>
              <textarea
                id="ct-mensagem"
                name="mensagem"
                required
                rows={4}
                value={v.mensagem}
                onChange={mudar}
                placeholder={t('contactos.form.mensagem')}
                className={`${campo} h-auto min-h-[120px] resize-y py-3`}
              />
            </div>
            <div data-nosnippet className="mt-1 flex flex-col gap-5 md:col-span-2 md:flex-row md:items-center md:justify-between md:gap-8">
              <label className="flex cursor-pointer items-start gap-3 text-[14px] leading-[1.5] text-[#243b4c]">
                <input
                  type="checkbox"
                  required
                  checked={aceita}
                  onChange={e => setAceita(e.target.checked)}
                  className="mt-[2px] h-[18px] w-[18px] flex-none cursor-pointer accent-[#0d2a45]"
                />
                <span>
                  {t('contactos.form.aceitoAntes')}{' '}
                  <Link to="/politica-privacidade" className="whitespace-nowrap font-medium text-[#0d2233] underline underline-offset-2">
                    {t('contactos.form.aceitoLigacao')}
                  </Link>{' '}
                  {t('contactos.form.aceitoDepois')}
                </span>
              </label>
              <button
                type="submit"
                disabled={aEnviar}
                className="h-[50px] w-full flex-none rounded-[8px] bg-[#0d2a45] px-8 text-[16px] font-bold text-white transition-colors hover:bg-[#163d60] disabled:opacity-60 md:w-auto md:min-w-[240px]"
              >
                {aEnviar ? t('contactos.form.aEnviar') : t('contactos.form.enviar')}
              </button>
            </div>
            <div aria-live="polite" className="md:col-span-2">
              {estado === 'success' && (
                <p className="rounded-[8px] border border-green-300 bg-green-50 px-4 py-3 text-[15px] text-green-800">{t('formulario.sucesso')}</p>
              )}
              {estado === 'error' && (
                <p className="rounded-[8px] border border-red-300 bg-red-50 px-4 py-3 text-[15px] text-red-800">{t('formulario.erro')}</p>
              )}
            </div>
          </motion.form>

          {/* Prefere falar diretamente? */}
          <motion.section
            {...aparecer()}
            aria-labelledby="contactos-direto"
            className="mt-12 rounded-[18px] px-6 py-7 text-white shadow-[0_18px_40px_rgba(10,34,56,0.22)] md:mt-14 md:px-9 md:py-8"
            style={{ backgroundImage: 'linear-gradient(120deg, #0d2a45 0%, #0a2136 100%)' }}
          >
            <h2 id="contactos-direto" className="text-[24px] font-bold leading-tight md:text-[30px]">
              {t('contactos.direto.titulo')}
            </h2>
            <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4 lg:gap-0 lg:divide-x lg:divide-white/20">
              <div className="lg:pr-6 xl:pr-8">
                <p className={rotuloDireto}>WhatsApp</p>
                <a href={ligacaoWhatsapp(TELEFONE)} target="_blank" rel="noopener noreferrer" className={valorDireto}>
                  {t('contactos.direto.whatsappAcao')}
                  <ChevronRight className="h-5 w-5 flex-none" aria-hidden="true" />
                </a>
              </div>
              <div className="lg:px-6 xl:px-8">
                <p className={rotuloDireto}>{t('contactos.direto.telefone')}</p>
                {verTelefone ? (
                  <a href={ligacaoTelefone(TELEFONE)} className={valorDireto}>
                    {TELEFONE}
                  </a>
                ) : (
                  <button type="button" onClick={() => setVerTelefone(true)} className={valorDireto}>
                    {t('contactos.direto.verTelefone')}
                    <ChevronRight className="h-5 w-5 flex-none" aria-hidden="true" />
                  </button>
                )}
              </div>
              <div className="min-w-0 lg:px-6 xl:px-8">
                <p className={rotuloDireto}>Email</p>
                {verEmail ? (
                  <a href={`mailto:${EMAIL}`} className={emailDireto}>
                    {EMAIL}
                  </a>
                ) : (
                  <button type="button" onClick={() => setVerEmail(true)} className={valorDireto}>
                    {t('contactos.direto.verEmail')}
                    <ChevronRight className="h-5 w-5 flex-none" aria-hidden="true" />
                  </button>
                )}
              </div>
              <div className="lg:pl-6 xl:pl-8">
                <p className={rotuloDireto}>{t('contactos.direto.horario')}</p>
                <p className="mt-2 text-[20px] font-semibold md:text-[22px] lg:text-[18px] xl:text-[22px]">{t('contactos.direto.horarioValor')}</p>
              </div>
            </div>
          </motion.section>
        </div>
      </section>

      {/* Venha conhecer-nos na Trofa */}
      <OfficeLocation />
    </div>
    </MotionConfig>
  );
};

export default ContactosPage;
