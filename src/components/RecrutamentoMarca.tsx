import React from 'react';
import { motion } from 'framer-motion';
import { BatteryFull, Check, Clapperboard, Contact, Grid3x3, MapPin, Pin, Play, Signal, Wifi } from 'lucide-react';
import { ehCasa, ehEmpreendimento, ondeFica, type Imovel } from '../lib/imoveisLista';
import { nomeCurto } from '../lib/carteiraRecrutamento';
import { useTranslatedRow } from '../lib/translations';
import { aparecer } from '../lib/aparecer';
import { Foto } from './RecrutamentoImoveis';

/**
 * /recrutamento, o marketing e a marca pessoal: ao lado do texto, o que a equipa prepara para cada consultor (um flyer, o perfil nas redes e o cartão de visita).
 * É um desenho feito aqui: a pessoa é fictícia e os imóveis e as fotografias deles são os que estão publicados no site. Nada fica a mexer depois de aparecer, para as
 * letras e as fotografias se verem nítidas.
 */
export type Marca = { etiqueta: string; titulo: string; texto: string; pontos: string[] };

/** A pessoa do desenho não existe: o nome é inventado e as três fotografias foram feitas por computador. Por isso, o perfil leva a palavra «Exemplo», sem seguidores nem outros números. */
const X = {
  etiqueta: 'Exemplo',
  nome: 'Leonor Vilar',
  conta: 'leonor.globalead',
  funcao: 'Consultora imobiliária',
  zona: 'Trofa e arredores',
  frase: 'Compra, venda e avaliação de casas',
  site: 'globalead.pt',
  retrato: '/fotos/recrutamento/perfil-exemplo-1.jpg',
  visita: '/fotos/recrutamento/perfil-exemplo-2.jpg',
  chaves: '/fotos/recrutamento/perfil-exemplo-3.jpg',
};

/** O conjunto da marca pessoal: um flyer, o perfil nas redes e o cartão de visita, com uma pessoa fictícia. Cada peça mede-se pela sua própria largura (cqw). */
const Peca: React.FC<{ className: string; de: number; rodar: number; atraso: number; children: React.ReactNode }> = ({ className, de, rodar, atraso, children }) => (
  <motion.div className={`absolute ${className}`} initial={{ opacity: 0, x: de, y: 30, rotate: 0 }} whileInView={{ opacity: 1, x: 0, y: 0, rotate: rodar }} viewport={{ once: true, amount: 0.3 }} transition={{ type: 'spring', stiffness: 120, damping: 17, delay: atraso }}>
    <div className="[container-type:inline-size]">{children}</div>
  </motion.div>
);
const Retrato: React.FC<{ className: string }> = ({ className }) => (
  <span className={`block flex-none overflow-hidden rounded-full ${className}`}><img src={X.retrato} alt="" decoding="async" className="h-full w-full origin-[50%_40%] scale-[1.3] object-cover" /></span>
);
const Verificado: React.FC<{ className: string }> = ({ className }) => (
  <svg viewBox="0 0 24 24" className={`flex-none ${className}`}>
    <path fill="#1a8fe8" d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z" />
    <path d="M8.4 12.2l2.5 2.5 4.8-5" fill="none" stroke="#fff" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
type Publicacao = { i?: Imovel; src?: string; marca?: 'fixa' | 'video' };
const KitMarca: React.FC<{ imoveis: Imovel[] }> = ({ imoveis }) => {
  const tr = useTranslatedRow();
  const casas = imoveis.filter(ehCasa), obras = imoveis.filter(ehEmpreendimento);
  const casa = (k: number) => (casas.length ? casas[k % casas.length] : undefined), obra = (k: number) => (obras.length ? obras[k % obras.length] : casa(k + 4));
  const doFlyer = casa(0);
  const publicacoes: Publicacao[] = [{ src: X.visita, marca: 'fixa' }, { i: obra(0) }, { i: casa(0), marca: 'video' }, { i: casa(1) }, { src: X.chaves }, { i: obra(1), marca: 'video' }, { i: casa(2) }, { i: casa(3) }, { i: obra(2) }];
  const destaques: { nome: string; i?: Imovel; src?: string }[] = [{ nome: 'Imóveis', i: casa(1) }, { nome: 'Obras', src: '/fotos/recrutamento/imoveis/vila-jardim-obra.jpg' }, { nome: 'Visitas', i: casa(0) }, { nome: 'Chaves', src: X.chaves }];
  const imagem = (p: { i?: Imovel; src?: string }, className: string) => (p.src ? <img src={p.src} alt="" decoding="async" className={`object-cover ${className}`} /> : <Foto i={p.i} className={className} />);
  return (
    <figure>
      <div aria-hidden="true" className="rc-kit relative mx-auto aspect-[36/46] w-full max-w-[605px] select-none sm:aspect-[605/585]">
        {/* o flyer de um imóvel, com quem o apresenta */}
        <Peca className="left-0 top-[17%] w-[46%] sm:top-[15%] sm:w-[40%]" de={70} rodar={-5} atraso={0.1}>
          <div className="overflow-hidden rounded-[5cqw] border border-[#dbe4ec] bg-white shadow-[0_26px_50px_-22px_rgba(13,34,51,0.45)]">
            <div className="relative">
              <Foto i={doFlyer} className="aspect-[1/0.95] w-full" />
              <span className="absolute left-[5cqw] top-[5cqw] rounded-full bg-white px-[4cqw] py-[1.6cqw] text-[5.4cqw] font-bold leading-tight text-[#0a2d49]">Em comercialização</span>
            </div>
            <div className="px-[5.5cqw] pb-[6.5cqw] pt-[6cqw]">
              <p className="truncate text-[7.3cqw] font-bold leading-tight text-[#0d2233]">{doFlyer ? nomeCurto(tr(doFlyer, 'title')).replace(/\s+em\s+.*$/i, '') : 'Apartamento'}</p>
              <p className="mt-[1cqw] truncate text-[6cqw] leading-snug text-[#50626f]">{doFlyer ? ondeFica(doFlyer) : 'Trofa'}</p>
              <div className="mt-[5cqw] flex items-center gap-[3.6cqw] border-t border-[#e3eaf0] pt-[5cqw]">
                <Retrato className="h-[15cqw] w-[15cqw]" />
                <span><span className="block text-[6.2cqw] font-bold leading-tight text-[#0d2233]">{X.nome}</span><span className="mt-[0.4cqw] block text-[5.4cqw] leading-snug text-[#50626f]">Consultora</span></span>
              </div>
            </div>
          </div>
        </Peca>
        {/* o perfil nas redes sociais */}
        <Peca className="left-[33%] top-0 w-[60%] sm:w-[46%]" de={0} rodar={0} atraso={0.25}>
          <div className="relative aspect-[278/560] overflow-hidden rounded-[13cqw] border-[2.7cqw] border-[#0d1b26] bg-white text-[#0d2233] shadow-[0_34px_60px_-24px_rgba(13,34,51,0.6)]">
            <div className="flex items-center justify-between px-[6.5cqw] pt-[2.8cqw] text-[4.5cqw] font-bold leading-none"><span>9:41</span><span className="flex items-center gap-[1.3cqw]"><Signal className="h-[4.6cqw] w-[4.6cqw]" strokeWidth={3} /><Wifi className="h-[4.6cqw] w-[4.6cqw]" strokeWidth={3} /><BatteryFull className="h-[5.8cqw] w-[5.8cqw]" /></span></div>
            <span className="absolute left-[37%] top-[1.9cqw] h-[6.2cqw] w-[26%] rounded-full bg-[#0d1b26]" />
            <div className="mt-[4.2cqw] flex items-center px-[5cqw]">
              <span className="text-[5.8cqw] font-bold leading-tight">{X.conta}</span><Verificado className="ml-[1.4cqw] h-[6.2cqw] w-[6.2cqw]" />
              <span className="ml-auto rounded-full bg-[#e8eff5] px-[2.8cqw] py-[1cqw] text-[4.2cqw] font-semibold leading-tight text-[#3d5566]">{X.etiqueta}</span>
            </div>
            <div className="mt-[3.8cqw] flex items-center gap-[4.2cqw] px-[5cqw]">
              <span className="flex-none rounded-full bg-gradient-to-tr from-[#1f6fb2] via-[#479fd0] to-[#9fd8f5] p-[0.95cqw]"><Retrato className="h-[27cqw] w-[27cqw] border-[0.9cqw] border-white" /></span>
              <span className="min-w-0">
                <span className="block text-[6.2cqw] font-bold leading-tight">{X.nome}</span>
                <span className="mt-[0.9cqw] block whitespace-nowrap text-[4.75cqw] leading-snug text-[#3d5566]">{X.funcao}</span>
                <span className="mt-[0.5cqw] flex items-center gap-[1cqw] whitespace-nowrap text-[4.75cqw] leading-snug text-[#3d5566]"><MapPin className="h-[4.6cqw] w-[4.6cqw] flex-none text-[#1f6fb2]" />{X.zona}</span>
              </span>
            </div>
            <p className="mt-[3.4cqw] whitespace-nowrap px-[5cqw] text-[4.75cqw] leading-[1.42]">{X.frase}<br /><span className="font-bold text-[#1f6fb2]">{X.site}</span></p>
            <div className="mt-[3.2cqw] grid grid-cols-2 gap-[2.4cqw] px-[5cqw] text-center text-[4.9cqw] font-bold leading-tight"><span className="rounded-[2.8cqw] bg-[#1f6fb2] py-[2.5cqw] text-white">Seguir</span><span className="rounded-[2.8cqw] bg-[#e8eff5] py-[2.5cqw]">Mensagem</span></div>
            <div className="mt-[3.8cqw] grid grid-cols-4 px-[2.8cqw] text-center">
              {destaques.map(d => <span key={d.nome}><span className="mx-auto block h-[16.4cqw] w-[16.4cqw] rounded-full border-[0.55cqw] border-[#c3d2de] p-[0.8cqw]">{imagem(d, 'h-full w-full rounded-full')}</span><span className="mt-[1.1cqw] block text-[4.2cqw] font-medium leading-tight">{d.nome}</span></span>)}
            </div>
            <div className="mt-[2.8cqw] grid grid-cols-3 border-t border-[#e3eaf0] text-[#7b8c99]">
              {[Grid3x3, Clapperboard, Contact].map((I, k) => <span key={k} className={`flex justify-center border-b-[0.6cqw] py-[2cqw] ${k ? 'border-transparent' : 'border-[#0d2233] text-[#0d2233]'}`}><I className="h-[6cqw] w-[6cqw]" /></span>)}
            </div>
            <div className="grid grid-cols-3 gap-[0.7cqw]">
              {publicacoes.map((p, k) => (
                <span key={k} className="relative block">
                  {imagem(p, 'aspect-square w-full')}
                  {p.marca && <span className="absolute right-[1.6cqw] top-[1.6cqw] flex h-[6.6cqw] w-[6.6cqw] items-center justify-center rounded-full bg-[#0d2233]/70 text-white">{p.marca === 'fixa' ? <Pin className="h-[3.9cqw] w-[3.9cqw]" fill="currentColor" /> : <Play className="h-[3.7cqw] w-[3.7cqw]" fill="currentColor" />}</span>}
                </span>
              ))}
            </div>
          </div>
        </Peca>
        {/* o cartão de visita */}
        <Peca className="bottom-[1.5%] right-0 w-[62%] sm:bottom-[3%] sm:w-[45%]" de={-70} rodar={4} atraso={0.4}>
          <div className="relative flex aspect-[1.62] flex-col justify-between overflow-hidden rounded-[5cqw] bg-white px-[7.5cqw] pb-[9cqw] pt-[6.5cqw] shadow-[0_26px_50px_-20px_rgba(13,34,51,0.55)] ring-1 ring-[#dbe4ec]">
            <span className="flex items-start justify-between"><img src="/fotos/logo-cabecalho.png" alt="" className="mt-[1.5cqw] h-[17cqw] w-auto" /><Retrato className="h-[24cqw] w-[24cqw]" /></span>
            <span><span className="block text-[8.2cqw] font-bold leading-tight text-[#0d2233]">{X.nome}</span><span className="mt-[0.8cqw] block text-[5.5cqw] leading-snug text-[#3d5566]">{X.funcao} · Trofa</span></span>
            <span className="absolute inset-x-0 bottom-0 h-[2.6cqw] bg-[#1689cd]" />
          </div>
        </Peca>
      </div>
      <figcaption className="sr-only">Exemplo de marca pessoal, com uma pessoa fictícia: um flyer de um imóvel, o perfil nas redes sociais e o cartão de visita.</figcaption>
    </figure>
  );
};

const RecrutamentoMarca: React.FC<{ c: Marca; imoveis: Imovel[] }> = ({ c, imoveis }) => (
  <section id="marca" className="scroll-mt-20 overflow-x-clip py-16 md:py-20" aria-labelledby="rc-marca">
    <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-16 lg:px-8">
      <div className="order-2 lg:order-1"><KitMarca imoveis={imoveis} /></div>
      <motion.div className="order-1 lg:order-2" {...aparecer()}>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#479fd0]">{c.etiqueta}</p>
        <h2 id="rc-marca" className="mt-4 text-3xl font-bold leading-tight text-gray-900 [text-wrap:balance] md:text-4xl">{c.titulo}</h2>
        <p className="mt-4 text-lg leading-relaxed text-gray-600">{c.texto}</p>
        <ul className="mt-6 space-y-3">
          {c.pontos.map(x => <li key={x} className="flex items-start gap-3 text-base leading-snug text-[#243b4c]"><Check className="mt-0.5 h-5 w-5 flex-none text-[#479fd0]" aria-hidden="true" />{x}</li>)}
        </ul>
      </motion.div>
    </div>
  </section>
);

export default RecrutamentoMarca;
