import React from 'react';
import { motion } from 'framer-motion';
import { Banknote, Bell, Calendar, FileText, Home, Landmark, LineChart, ListChecks, MapPin, Megaphone, Phone, Users, type LucideIcon } from 'lucide-react';
import { FaWhatsapp } from 'react-icons/fa';
import '../styles/RecrutamentoInteracao.css';

/**
 * /recrutamento, a imagem ilustrativa do CRM (28/12, pedido do Carlos: «Mais partes do CRM por exemplo tipo em pop ups nesta imagem»): a janela
 * com o dia de trabalho e, por cima, quatro pop-ups com outras partes do CRM. É um desenho feito aqui, só com dados FICTÍCIOS (sem nomes de
 * pessoas), e só mostra partes que o CRM tem mesmo. 28/12: a legenda «Imagem ilustrativa…» saiu
 * (pedido do Carlos); fica só a descrição para quem ouve a página, que não se vê.
 * 29/12 («parece desfocado»): letras maiores e mais escuras, e os pop-ups já não flutuam sem parar. Um texto em movimento contínuo fica entre dois pontos do
 * ecrã e perde nitidez, sobretudo num ecrã Full HD com a página a 80 %. O movimento é só o de entrada, as barras a encher e o ponto do aviso.
 */
const MENU: [string, LucideIcon][] = [
  ['Hoje', ListChecks], ['Compradores', Users], ['Vendedores', Home], ['Estudos de mercado', LineChart], ['Negócios', FileText],
  ['Agenda', Calendar], ['Crédito habitação', Landmark], ['Marketing', Megaphone],
];
const ETAPAS = ['Novo', 'Qualificado', 'Visita', 'Proposta', 'Escritura'];
const TAREFAS = [
  { hora: '10:00', tipo: 'Visita', texto: 'Apartamento T3 · Trofa', estado: 'Confirmada' },
  { hora: '11:30', tipo: 'Chamada', texto: 'Proprietário · Santo Tirso', estado: 'Por fazer' },
  { hora: '15:00', tipo: 'Angariação', texto: 'Apartamento T2 · Maia', estado: 'Agendada' },
  { hora: '17:30', tipo: 'Proposta', texto: 'Moradia T4 · Trofa', estado: 'Em negociação' },
];
// só a largura das barras; os números não aparecem (28/12), para não parecerem resultados reais
const FUNIL = [['Contactos', 24], ['Visitas', 11], ['Propostas', 5], ['Escrituras', 3]] as const;

/** Um pop-up: aparece com um pequeno salto, um a seguir ao outro, e depois fica parado, para o texto se ver nítido. */
export const PopUp: React.FC<{ atraso: number; className: string; children: React.ReactNode }> = ({ atraso, className, children }) => (
  <motion.div
    className={`z-10 ${className}`}
    initial={{ opacity: 0, scale: 0.86, y: 18 }} whileInView={{ opacity: 1, scale: 1, y: 0 }} viewport={{ once: true, amount: 0.4 }}
    transition={{ type: 'spring', stiffness: 260, damping: 20, delay: atraso }}
  >
    <div className="rc-popup rounded-2xl border border-[#dbe4ec] bg-white p-4 shadow-[0_24px_48px_-18px_rgba(13,34,51,0.38)]">{children}</div>
  </motion.div>
);
const Titulo: React.FC<{ children: React.ReactNode; nota?: string }> = ({ children, nota }) => (
  <p className="flex items-baseline justify-between gap-3 text-[15px] font-bold text-[#0d2233]">{children}{nota && <span className="flex-none text-[13px] font-medium text-[#5b6c79]">{nota}</span>}</p>
);

const RecrutamentoCrm: React.FC = () => (
  <figure>
    <div aria-hidden="true" className="relative mx-auto max-w-[560px] select-none pt-11 md:max-w-[800px] md:pb-[116px] md:pl-6 md:pr-[160px]">
      {/* a janela do CRM */}
      <div className="overflow-hidden rounded-2xl border border-[#dfe7ee] bg-white shadow-[0_30px_60px_-30px_rgba(13,34,51,0.35)]">
        <div className="flex items-center gap-1.5 border-b border-[#edf1f5] bg-[#f7f9fb] px-4 py-3">
          <span className="h-2.5 w-2.5 rounded-full bg-[#dfe5ea]" /><span className="h-2.5 w-2.5 rounded-full bg-[#dfe5ea]" /><span className="h-2.5 w-2.5 rounded-full bg-[#dfe5ea]" />
          <span className="ml-3 hidden text-[13px] font-medium text-[#5b6c79] sm:block">CRM Globalead</span>
        </div>
        <div className="flex">
          <div className="hidden w-[168px] flex-none bg-[#0d2233] px-2 py-4 sm:block xl:w-[186px]">
            {MENU.map(([m, I], i) => (
              <p key={m} className={`flex items-center gap-2 whitespace-nowrap rounded-md px-2.5 py-2 text-[12.5px] xl:py-[9px] xl:text-[13.5px] ${i === 0 ? 'bg-white/15 font-semibold text-white' : 'text-white/85'}`}><I className="h-4 w-4 flex-none" />{m}</p>
            ))}
          </div>
          <div className="min-w-0 flex-1 p-4 pb-10 max-[379px]:px-3 md:p-4 md:pb-[84px] xl:px-[18px]">
            <p className="text-[18px] font-bold leading-tight text-[#0d2233]">Hoje</p>
            <div className="mt-3 flex flex-wrap gap-1">
              {ETAPAS.map((e, i) => <span key={e} className={`rounded-full px-2 py-1 text-[12px] font-semibold leading-[1.4] ${i === 0 ? 'hidden sm:block' : ''} ${i === 2 ? 'bg-[#0d2233] text-white' : 'bg-[#e8eff5] text-[#3d5566]'}`}>{e}</span>)}
            </div>
            <ul className="mt-4 divide-y divide-[#e3eaf0] rounded-xl border border-[#e3eaf0]">
              {TAREFAS.map((t, i) => (
                <motion.li key={t.hora} className="flex items-center gap-2.5 px-3 py-[13px] max-[379px]:gap-2 max-[379px]:px-2.5" initial={{ opacity: 0, x: -10 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, amount: 0.5 }} transition={{ duration: 0.4, delay: 0.15 + i * 0.1 }}>
                  <span className="w-[42px] flex-none text-[14.5px] font-bold tabular-nums text-[#0d2233]">{t.hora}</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[15px] font-bold leading-snug text-[#0d2233]">{t.tipo}</p>
                    <p className="mt-0.5 truncate text-[13px] leading-snug text-[#50626f] max-[379px]:text-[12px] xl:text-[13.5px]">{t.texto}</p>
                  </div>
                  <span className="flex-none rounded-full bg-[#e2f0fa] px-2.5 py-1 text-[12px] font-semibold leading-[1.4] text-[#19639f] xl:text-[12.5px]">{t.estado}</span>
                </motion.li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* 1. um contacto novo do site */}
      <PopUp atraso={0.45} className="absolute right-0 top-0 w-[262px] md:right-5">
        <div className="flex items-center gap-3">
          <span className="relative flex h-11 w-11 flex-none items-center justify-center rounded-full bg-[#0d2233] text-white"><Bell className="h-5 w-5" /><span className="rc-pulsa absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-white bg-[#1689cd]" /></span>
          <div className="min-w-0">
            <p className="text-[15px] font-bold leading-snug text-[#0d2233]">Novo contacto do site</p>
            <p className="mt-0.5 text-[14px] leading-snug text-[#50626f]">Procura um T3 na Maia</p>
          </div>
        </div>
      </PopUp>

      {/* 2. a mensagem de WhatsApp: a sugestão é revista e enviada pelo consultor */}
      <PopUp atraso={1.05} className="relative -mt-5 ml-auto w-[262px] md:absolute md:right-0 md:top-[222px] md:mt-0 md:w-[188px] xl:-right-4 xl:w-[204px]">
        <p className="flex items-center gap-2 whitespace-nowrap text-[15px] font-bold text-[#0d2233]"><FaWhatsapp className="h-[18px] w-[18px] flex-none text-[#1f9a52]" />Mensagem pronta</p>
        <p className="mt-2.5 rounded-xl rounded-tl-sm bg-[#e3f5ea] px-3 py-2.5 text-[14px] leading-snug text-[#1d3f31]">Bom dia. Confirmo a visita de sábado, às 10:00.</p>
        <span className="mt-2.5 block rounded-lg bg-[#0d2233] py-2 text-center text-[13.5px] font-semibold text-white">Rever e enviar</span>
      </PopUp>

      {/* 3. a ficha do cliente */}
      <PopUp atraso={0.65} className="relative -mt-2 w-[288px] md:absolute md:bottom-0 md:left-0 md:mt-0">
        <Titulo nota="Comprador">Ficha do cliente</Titulo>
        <ul className="mt-3 space-y-2 text-[14px] leading-snug text-[#2f4757]">
          <li className="flex items-center gap-2"><MapPin className="h-4 w-4 flex-none text-[#1f6fb2]" />T3 na Trofa ou na Maia</li>
          <li className="flex items-center gap-2"><Banknote className="h-4 w-4 flex-none text-[#1f6fb2]" />Até 250 000 €, crédito em análise</li>
          <li className="flex items-center gap-2"><Phone className="h-4 w-4 flex-none text-[#1f6fb2]" />Próxima ação: ligar na quinta-feira</li>
        </ul>
        <div className="mt-3.5 flex gap-1">{[1, 1, 1, 0, 0].map((x, i) => <motion.span key={i} className={`h-1.5 flex-1 rounded-full ${x ? 'bg-[#1689cd]' : 'bg-[#e3eaf0]'}`} initial={{ opacity: 0.2 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ delay: 1 + i * 0.12 }} />)}</div>
      </PopUp>

      {/* 4. os negócios por etapa */}
      <PopUp atraso={0.85} className="relative -mt-2 ml-auto w-[288px] md:absolute md:bottom-3 md:right-1 md:mt-0">
        <Titulo>Negócios por etapa</Titulo>
        <ul className="mt-3 space-y-2">
          {FUNIL.map(([e, n], i) => (
            <li key={e} className="grid grid-cols-[78px_minmax(0,1fr)] items-center gap-2 text-[14px] leading-snug text-[#2f4757]">
              {e}
              <motion.span className="block h-2.5 overflow-hidden rounded-full bg-[#e8eff5]" initial="vazia" whileInView="cheia" viewport={{ once: true }}>
                <motion.span className="rc-barra block h-full origin-left rounded-full bg-[#1689cd]" style={{ width: `${(n / 24) * 100}%`, opacity: 1 - i * 0.12 }} variants={{ vazia: { scaleX: 0 }, cheia: { scaleX: 1, transition: { duration: 0.8, ease: 'easeOut', delay: 1.05 + i * 0.12 } } }} />
              </motion.span>
            </li>
          ))}
        </ul>
      </PopUp>
    </div>
    <figcaption className="sr-only">Exemplo do CRM da Globalead Portugal: as tarefas do dia, um novo contacto do site, a ficha de um cliente e os negócios por etapa.</figcaption>
  </figure>
);

export default RecrutamentoCrm;
