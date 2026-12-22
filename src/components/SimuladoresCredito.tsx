import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { LucideIcon } from 'lucide-react';

/*
 * Simuladores da página /credito (17/12/2026), integrados na página: quatro separadores em cima e, por baixo,
 * o simulador escolhido. Fazem as contas no próprio site: não enviam nem gravam nada.
 * Textos: src/i18n/locales/pt.json — separadores em "creditoPagina.simuladores", campos e resultados em "creditoPagina.sim".
 * Valores fiscais: tabelas de IMT de 2026 para o Continente (Orçamento do Estado para 2026, escalões +2%),
 * Imposto do Selo (verba 1.1: 0,8% na compra; verba 17.1.4: 0,6% no crédito a 5 ou mais anos),
 * isenção para jovens até 35 anos (primeira habitação própria e permanente) e IMI (0,3% a 0,45%; IMI Familiar).
 * Atualizar as tabelas quando mudarem (normalmente com cada Orçamento do Estado).
 */

// Simulador aberto ao entrar na página (posição na lista): «Que casa posso comprar?».
const SIMULADOR_POR_DEFEITO = 0;

// «Que casa posso comprar?»: prestação até 35% do rendimento líquido e financiamento até 90% do valor da casa.
const ESFORCO_MAXIMO = 0.35;
const FINANCIAMENTO_MAXIMO = 0.9;

interface Escalao {
  ate: number;
  taxa: number;
  abater: number;
}

// IMT 2026, Continente: habitação própria e permanente.
const IMT_HPP: Escalao[] = [
  { ate: 106346, taxa: 0, abater: 0 },
  { ate: 145470, taxa: 0.02, abater: 2126.92 },
  { ate: 198347, taxa: 0.05, abater: 6491.02 },
  { ate: 330539, taxa: 0.07, abater: 10457.96 },
  { ate: 660982, taxa: 0.08, abater: 13763.35 },
  { ate: 1150853, taxa: 0.06, abater: 0 },
  { ate: Infinity, taxa: 0.075, abater: 0 },
];

// IMT 2026, Continente: habitação secundária ou para arrendar.
const IMT_SECUNDARIA: Escalao[] = [
  { ate: 106346, taxa: 0.01, abater: 0 },
  { ate: 145470, taxa: 0.02, abater: 1063.46 },
  { ate: 198347, taxa: 0.05, abater: 5427.56 },
  { ate: 330539, taxa: 0.07, abater: 9394.5 },
  { ate: 633931, taxa: 0.08, abater: 12699.89 },
  { ate: 1150853, taxa: 0.06, abater: 0 },
  { ate: Infinity, taxa: 0.075, abater: 0 },
];

// Jovens até 35 anos, primeira habitação própria e permanente: isenção total até ao fim do 4.º escalão;
// até ao fim do 5.º, o IMT (8%) e o Imposto do Selo (0,8%) incidem só sobre a parte acima do 4.º escalão.
const JOVEM_ISENCAO_TOTAL = 330539;
const JOVEM_ISENCAO_PARCIAL = 660982;

const SELO_COMPRA = 0.008;
const SELO_CREDITO = 0.006;

// IMI Familiar: dedução fixa por número de dependentes (0, 1, 2, 3 ou mais), se o município a aplicar.
const IMI_FAMILIAR = [0, 30, 70, 140];

export function prestacaoMensal(capital: number, taxaAnual: number, anos: number): number {
  const meses = Math.round(anos * 12);
  if (capital <= 0 || meses <= 0) return 0;
  const taxaMensal = taxaAnual / 100 / 12;
  if (taxaMensal <= 0) return capital / meses;
  return (capital * taxaMensal) / (1 - Math.pow(1 + taxaMensal, -meses));
}

export function capitalPelaPrestacao(prestacao: number, taxaAnual: number, anos: number): number {
  const meses = Math.round(anos * 12);
  if (prestacao <= 0 || meses <= 0) return 0;
  const taxaMensal = taxaAnual / 100 / 12;
  if (taxaMensal <= 0) return prestacao * meses;
  return (prestacao * (1 - Math.pow(1 + taxaMensal, -meses))) / taxaMensal;
}

export function impostosDaCompra(valor: number, destino: 'hpp' | 'secundaria', jovem: boolean, credito: number) {
  const tabela = destino === 'hpp' ? IMT_HPP : IMT_SECUNDARIA;
  const escalao = tabela.find((e) => valor <= e.ate) ?? tabela[tabela.length - 1];
  let imt = Math.max(0, valor * escalao.taxa - escalao.abater);
  let seloCompra = Math.max(0, valor) * SELO_COMPRA;
  if (jovem && destino === 'hpp') {
    if (valor <= JOVEM_ISENCAO_TOTAL) {
      imt = 0;
      seloCompra = 0;
    } else if (valor <= JOVEM_ISENCAO_PARCIAL) {
      const excedente = valor - JOVEM_ISENCAO_TOTAL;
      imt = excedente * 0.08;
      seloCompra = excedente * SELO_COMPRA;
    }
  }
  const seloCredito = Math.max(0, credito) * SELO_CREDITO;
  return { imt, seloCompra, seloCredito, total: imt + seloCompra + seloCredito };
}

// Leitura dos campos (só a leitura: as contas não mudam).
// Valores em euros: aceita «250000», «250 000», «250.000» ou «2500,50».
const euro = (texto: string) => {
  let s = String(texto).trim().replace(/[\s €]/g, '');
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  const valor = Number(s);
  return Number.isFinite(valor) && valor > 0 ? valor : 0;
};

// Taxas e anos: aceita «3,5» ou «3.5».
const numero = (texto: string) => {
  const valor = Number(String(texto).trim().replace(/[\s %]/g, '').replace(',', '.'));
  return Number.isFinite(valor) && valor > 0 ? valor : 0;
};

const euros = (valor: number, casas = 0) =>
  new Intl.NumberFormat('pt-PT', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: casas,
    maximumFractionDigits: casas,
  }).format(Number.isFinite(valor) ? valor : 0);

const percentagem = (valor: number) =>
  new Intl.NumberFormat('pt-PT', { style: 'percent', maximumFractionDigits: 0 }).format(valor);

const semMovimento = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const estiloCampo =
  'w-full rounded-lg border border-[#d5e3f0] bg-white px-3.5 py-2.5 text-base text-[#0d2233] focus:border-[#1689cd] focus:outline-none focus:ring-2 focus:ring-[#1689cd]/20 md:text-[15px]';

interface CampoProps extends React.InputHTMLAttributes<HTMLInputElement> {
  id: string;
  rotulo: string;
  sufixo?: string;
  ajuda?: string;
}

// Campo numérico: abre o teclado de números no telemóvel (com vírgula nas taxas: inputMode="decimal").
const Campo: React.FC<CampoProps> = ({ id, rotulo, sufixo, ajuda, inputMode = 'numeric', ...resto }) => (
  <div>
    <label htmlFor={id} className="block text-sm font-semibold text-[#0d2233]">
      {rotulo}
    </label>
    <div className="relative mt-1.5">
      <input
        id={id}
        type="text"
        inputMode={inputMode}
        autoComplete="off"
        spellCheck={false}
        className={`${estiloCampo} ${sufixo ? 'pr-12' : ''}`}
        {...resto}
      />
      {sufixo && (
        <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-sm text-gray-500">{sufixo}</span>
      )}
    </div>
    {ajuda && <p className="mt-1 text-xs leading-relaxed text-gray-500">{ajuda}</p>}
  </div>
);

const Linha: React.FC<{ rotulo: string; valor: string }> = ({ rotulo, valor }) => (
  <div className="flex items-baseline justify-between gap-4 border-t border-[#DCE5EA] py-2.5 text-sm">
    <span className="text-[#5F6D76]">{rotulo}</span>
    <span className="whitespace-nowrap font-semibold">{valor}</span>
  </div>
);

interface ResultadoProps {
  titulo: string;
  valor: string;
  children?: React.ReactNode;
  aoPedirAnalise: () => void;
}

const Resultado: React.FC<ResultadoProps> = ({ titulo, valor, children, aoPedirAnalise }) => {
  const { t } = useTranslation();
  return (
    // Estilo claro da caixa (pedido do Carlos, 21/12): fundo #F3F7F9, borda de 1 px #DCE6EC e sombra muito suave. A margem
    // interior tem menos 1 px (19/23 em vez de 20/24) para a borda não mudar as medidas nem a posição de nada.
    <div
      className="flex flex-col rounded-xl border border-[#DCE6EC] bg-[#F3F7F9] p-[19px] text-[#0C2535] shadow-[0_2px_10px_rgba(12,37,53,0.06)] sm:p-[23px]"
      aria-live="polite"
    >
      <p className="text-sm font-medium text-[#1689cd]">{titulo}</p>
      <p className="mt-1 text-3xl font-bold md:text-[34px]">{valor}</p>
      <div className="mt-4">{children}</div>
      <button
        type="button"
        onClick={aoPedirAnalise}
        className="mt-5 w-full rounded-lg bg-[#0C2535] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#163a50]"
      >
        {t('creditoPagina.sim.pedirAnalise')}
      </button>
    </div>
  );
};

const SimuladorCasa: React.FC<{ aoPedirAnalise: () => void }> = ({ aoPedirAnalise }) => {
  const { t } = useTranslation();
  const s = (chave: string) => t(`creditoPagina.sim.${chave}`);
  const [rendimento, setRendimento] = useState('2500');
  const [outros, setOutros] = useState('0');
  const [poupanca, setPoupanca] = useState('40000');
  const [prazo, setPrazo] = useState('30');
  const [taxa, setTaxa] = useState('3');

  const prestacaoMaxima = Math.max(0, euro(rendimento) * ESFORCO_MAXIMO - euro(outros));
  const creditoMaximo = capitalPelaPrestacao(prestacaoMaxima, numero(taxa), numero(prazo));
  const limitePelaEntrada = euro(poupanca) / (1 - FINANCIAMENTO_MAXIMO);
  const preco = Math.max(0, Math.min(creditoMaximo + euro(poupanca), limitePelaEntrada));
  const credito = Math.max(0, preco - euro(poupanca));
  const limitadoPelaEntrada = limitePelaEntrada < creditoMaximo + euro(poupanca);

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div className="space-y-4">
        <Campo id="sc-rendimento" rotulo={s('rendimento')} sufixo="€" value={rendimento} onChange={(e) => setRendimento(e.target.value)} />
        <Campo id="sc-outros" rotulo={s('outrosCreditos')} sufixo="€" value={outros} onChange={(e) => setOutros(e.target.value)} />
        <Campo id="sc-poupanca" rotulo={s('poupanca')} sufixo="€" value={poupanca} onChange={(e) => setPoupanca(e.target.value)} />
        <div className="grid grid-cols-2 gap-4">
          <Campo id="sc-prazo" rotulo={s('prazo')} value={prazo} onChange={(e) => setPrazo(e.target.value)} />
          <Campo id="sc-taxa" rotulo={s('taxa')} sufixo="%" inputMode="decimal" value={taxa} onChange={(e) => setTaxa(e.target.value)} />
        </div>
      </div>
      <Resultado titulo={s('casaAte')} valor={euros(preco)} aoPedirAnalise={aoPedirAnalise}>
        <Linha rotulo={s('credito')} valor={euros(credito)} />
        <Linha rotulo={s('prestacaoMensal')} valor={euros(prestacaoMensal(credito, numero(taxa), numero(prazo)), 2)} />
        <Linha rotulo={s('entrada')} valor={euros(Math.min(euro(poupanca), preco))} />
        {limitadoPelaEntrada && <p className="mt-2 text-xs leading-relaxed text-[#5F6D76]">{s('limiteEntrada')}</p>}
        <p className="mt-2 text-xs leading-relaxed text-[#5F6D76]">{s('casaNota')}</p>
      </Resultado>
    </div>
  );
};

const SimuladorPrestacao: React.FC<{ aoPedirAnalise: () => void }> = ({ aoPedirAnalise }) => {
  const { t } = useTranslation();
  const s = (chave: string) => t(`creditoPagina.sim.${chave}`);
  const [valor, setValor] = useState('250000');
  const [entrada, setEntrada] = useState('25000');
  const [prazo, setPrazo] = useState('30');
  const [taxa, setTaxa] = useState('3');

  const credito = Math.max(0, euro(valor) - euro(entrada));
  const financiamento = euro(valor) > 0 ? credito / euro(valor) : 0;
  const prestacao = prestacaoMensal(credito, numero(taxa), numero(prazo));
  const totalPago = prestacao * Math.round(numero(prazo) * 12);

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div className="space-y-4">
        <Campo id="sp-valor" rotulo={s('valorCasa')} sufixo="€" value={valor} onChange={(e) => setValor(e.target.value)} />
        <Campo id="sp-entrada" rotulo={s('entrada')} sufixo="€" value={entrada} onChange={(e) => setEntrada(e.target.value)} />
        <div className="grid grid-cols-2 gap-4">
          <Campo id="sp-prazo" rotulo={s('prazo')} value={prazo} onChange={(e) => setPrazo(e.target.value)} />
          <Campo id="sp-taxa" rotulo={s('taxa')} sufixo="%" inputMode="decimal" value={taxa} onChange={(e) => setTaxa(e.target.value)} />
        </div>
      </div>
      <Resultado titulo={s('prestacaoMensal')} valor={euros(prestacao, 2)} aoPedirAnalise={aoPedirAnalise}>
        <Linha rotulo={s('montanteCredito')} valor={`${euros(credito)} (${percentagem(financiamento)})`} />
        <Linha rotulo={s('totalJuros')} valor={euros(Math.max(0, totalPago - credito))} />
        <Linha rotulo={s('totalPagar')} valor={euros(totalPago)} />
        {financiamento > FINANCIAMENTO_MAXIMO && (
          <p className="mt-2 text-xs font-medium leading-relaxed text-[#5F6D76]">{s('aviso90')}</p>
        )}
        <p className="mt-2 text-xs leading-relaxed text-[#5F6D76]">{s('prestacaoNota')}</p>
      </Resultado>
    </div>
  );
};

const SimuladorImpostos: React.FC<{ aoPedirAnalise: () => void }> = ({ aoPedirAnalise }) => {
  const { t } = useTranslation();
  const s = (chave: string) => t(`creditoPagina.sim.${chave}`);
  const [valor, setValor] = useState('250000');
  const [destino, setDestino] = useState<'hpp' | 'secundaria'>('hpp');
  const [jovem, setJovem] = useState(false);
  const [credito, setCredito] = useState('225000');

  const r = impostosDaCompra(euro(valor), destino, jovem, euro(credito));

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div className="space-y-4">
        <Campo id="si-valor" rotulo={s('valorCompra')} sufixo="€" value={valor} onChange={(e) => setValor(e.target.value)} />
        <div>
          <label htmlFor="si-destino" className="block text-sm font-semibold text-[#0d2233]">
            {s('destino')}
          </label>
          <select
            id="si-destino"
            value={destino}
            onChange={(e) => setDestino(e.target.value === 'secundaria' ? 'secundaria' : 'hpp')}
            className={`${estiloCampo} mt-1.5`}
          >
            <option value="hpp">{s('destinoHpp')}</option>
            <option value="secundaria">{s('destinoSecundaria')}</option>
          </select>
        </div>
        <label className={`flex items-start gap-3 text-sm leading-relaxed ${destino === 'hpp' ? 'text-[#0d2233]' : 'text-gray-400'}`}>
          <input
            type="checkbox"
            checked={jovem && destino === 'hpp'}
            disabled={destino !== 'hpp'}
            onChange={(e) => setJovem(e.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0"
            style={{ accentColor: '#0d2233' }}
          />
          <span>{s('jovem')}</span>
        </label>
        <Campo id="si-credito" rotulo={s('valorCredito')} sufixo="€" value={credito} onChange={(e) => setCredito(e.target.value)} />
      </div>
      <Resultado titulo={s('totalImpostos')} valor={euros(r.total, 2)} aoPedirAnalise={aoPedirAnalise}>
        <Linha rotulo={s('imt')} valor={euros(r.imt, 2)} />
        <Linha rotulo={s('seloCompra')} valor={euros(r.seloCompra, 2)} />
        <Linha rotulo={s('seloCredito')} valor={euros(r.seloCredito, 2)} />
        <p className="mt-2 text-xs leading-relaxed text-[#5F6D76]">{s('impostosNota')}</p>
      </Resultado>
    </div>
  );
};

const SimuladorImi: React.FC<{ aoPedirAnalise: () => void }> = ({ aoPedirAnalise }) => {
  const { t } = useTranslation();
  const s = (chave: string) => t(`creditoPagina.sim.${chave}`);
  const opcoes = t('creditoPagina.sim.dependentesOpcoes', { returnObjects: true }) as unknown;
  const dependentesOpcoes = Array.isArray(opcoes) ? (opcoes as string[]) : [];
  const [vpt, setVpt] = useState('120000');
  const [taxa, setTaxa] = useState('0,3');
  const [dependentes, setDependentes] = useState(0);

  const taxaValida = Math.min(Math.max(numero(taxa), 0.3), 0.45);
  const deducao = IMI_FAMILIAR[Math.min(dependentes, IMI_FAMILIAR.length - 1)] ?? 0;
  const imi = Math.max(0, (euro(vpt) * taxaValida) / 100 - deducao);

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div className="space-y-4">
        <Campo id="sm-vpt" rotulo={s('vpt')} sufixo="€" ajuda={s('vptAjuda')} value={vpt} onChange={(e) => setVpt(e.target.value)} />
        <Campo id="sm-taxa" rotulo={s('taxaImi')} sufixo="%" inputMode="decimal" ajuda={s('taxaImiAjuda')} value={taxa} onChange={(e) => setTaxa(e.target.value)} />
        <div>
          <label htmlFor="sm-dependentes" className="block text-sm font-semibold text-[#0d2233]">
            {s('dependentes')}
          </label>
          <select
            id="sm-dependentes"
            value={dependentes}
            onChange={(e) => setDependentes(Number(e.target.value) || 0)}
            className={`${estiloCampo} mt-1.5`}
          >
            {dependentesOpcoes.map((opcao, indice) => (
              <option key={opcao} value={indice}>
                {opcao}
              </option>
            ))}
          </select>
        </div>
      </div>
      <Resultado titulo={s('imiAnual')} valor={euros(imi, 2)} aoPedirAnalise={aoPedirAnalise}>
        <Linha rotulo={s('taxaAplicada')} valor={`${taxaValida.toLocaleString('pt-PT', { maximumFractionDigits: 3 })}%`} />
        {deducao > 0 && <Linha rotulo={s('imiFamiliar')} valor={`− ${euros(deducao)}`} />}
        <p className="mt-2 text-xs leading-relaxed text-[#5F6D76]">{s('imiNota')}</p>
      </Resultado>
    </div>
  );
};

// Pela mesma ordem dos separadores em "creditoPagina.simuladores".
const SIMULADORES = [SimuladorCasa, SimuladorPrestacao, SimuladorImpostos, SimuladorImi];

interface Separador {
  titulo: string;
  texto: string;
  cabecalho?: { titulo: string; texto: string };
}

interface SimuladoresProps {
  icones: LucideIcon[];
  aoPedirAnalise: () => void;
}

/**
 * Os quatro simuladores na página: separadores em cima e o simulador escolhido por baixo, sempre um aberto.
 * Os outros três ficam escondidos (não abertos) e guardam o que a pessoa já escreveu.
 * 5.ª versão (18/12): ficam num bloco azul-escuro com fotografia; os separadores e o simulador aberto são caixas claras,
 * de cantos redondos e sombra suave; o separador aberto fica branco com borda azul (os outros, azul muito claro) e os
 * separadores reagem ao passar o rato como os outros cartões da página (src/styles/CreditoInteracao.css).
 */
const SimuladoresCredito: React.FC<SimuladoresProps> = ({ icones, aoPedirAnalise }) => {
  const { t } = useTranslation();
  const valor = t('creditoPagina.simuladores', { returnObjects: true }) as unknown;
  const separadores = (Array.isArray(valor) ? (valor as Separador[]) : []).slice(0, SIMULADORES.length);
  const [ativo, setAtivo] = useState(SIMULADOR_POR_DEFEITO);
  const separadoresRef = useRef<(HTMLButtonElement | null)[]>([]);
  const paineisRef = useRef<(HTMLDivElement | null)[]>([]);
  const primeiraVez = useRef(true);

  // Troca suave e rápida: o simulador novo aparece com um esbatimento curto (sem animação se a pessoa as desligou).
  useEffect(() => {
    if (primeiraVez.current) {
      primeiraVez.current = false;
      return;
    }
    const painel = paineisRef.current[ativo];
    if (!painel || semMovimento() || typeof painel.animate !== 'function') return;
    painel.animate(
      [
        { opacity: 0, transform: 'translateY(6px)' },
        { opacity: 1, transform: 'translateY(0)' },
      ],
      { duration: 220, easing: 'ease-out' },
    );
  }, [ativo]);

  // Teclado: setas esquerda/direita, Início e Fim mudam de separador.
  const teclas = (evento: React.KeyboardEvent<HTMLButtonElement>, indice: number) => {
    const total = separadores.length;
    let novo = -1;
    if (evento.key === 'ArrowRight') novo = (indice + 1) % total;
    else if (evento.key === 'ArrowLeft') novo = (indice - 1 + total) % total;
    else if (evento.key === 'Home') novo = 0;
    else if (evento.key === 'End') novo = total - 1;
    if (novo < 0) return;
    evento.preventDefault();
    setAtivo(novo);
    separadoresRef.current[novo]?.focus({ preventScroll: true });
  };

  return (
    <div>
      <div
        role="tablist"
        aria-label={t('creditoPagina.simuladoresEtiqueta')}
        className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4"
      >
        {separadores.map((separador, indice) => {
          const escolhido = indice === ativo;
          const Icone = icones[indice];
          return (
            <button
              key={separador.titulo}
              ref={(el) => {
                separadoresRef.current[indice] = el;
              }}
              type="button"
              role="tab"
              id={`simulador-separador-${indice}`}
              aria-selected={escolhido}
              aria-controls={`simulador-painel-${indice}`}
              tabIndex={escolhido ? 0 : -1}
              onClick={() => setAtivo(indice)}
              onKeyDown={(evento) => teclas(evento, indice)}
              className={`cr-cartao flex items-center gap-2.5 rounded-xl border-2 p-3 text-left shadow-[0_10px_28px_rgba(0,0,0,0.18)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#79b2e9] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0d2233] md:flex-col md:items-start md:gap-0 md:p-5 ${
                escolhido ? 'cr-destaque border-[#1689cd] bg-white' : 'border-transparent bg-[#e6eef6]'
              }`}
            >
              {Icone && (
                <Icone
                  className={`cr-icone h-6 w-6 shrink-0 md:h-8 md:w-8 ${escolhido ? 'text-[#1689cd]' : 'text-[#7f9bb3]'}`}
                  strokeWidth={1.6}
                  aria-hidden="true"
                />
              )}
              <span
                className={`text-sm leading-snug md:mt-3 md:text-base ${
                  escolhido ? 'font-bold text-[#0d2233]' : 'font-semibold text-[#3b5468]'
                }`}
              >
                {separador.titulo}
              </span>
              {/* No telemóvel a descrição não aparece no separador (fica no topo do simulador escolhido). */}
              <span className="mt-1.5 hidden text-sm leading-relaxed text-gray-600 md:block">{separador.texto}</span>
            </button>
          );
        })}
      </div>

      {SIMULADORES.map((Simulador, indice) => {
        const cabecalho = separadores[indice]?.cabecalho;
        return (
          <div
            key={indice}
            ref={(el) => {
              paineisRef.current[indice] = el;
            }}
            role="tabpanel"
            id={`simulador-painel-${indice}`}
            aria-labelledby={`simulador-separador-${indice}`}
            hidden={indice !== ativo}
            className="mt-4 rounded-2xl bg-white p-5 shadow-[0_20px_44px_rgba(0,0,0,0.24)] sm:p-7 md:mt-5"
          >
            {cabecalho ? (
              <div className="mb-6 max-w-3xl">
                <h3 className="text-xl font-bold text-[#0d2233] md:text-2xl">{cabecalho.titulo}</h3>
                <p className="mt-2 leading-relaxed text-gray-600">{cabecalho.texto}</p>
              </div>
            ) : (
              <p className="mb-5 leading-relaxed text-gray-600 md:hidden">{separadores[indice]?.texto}</p>
            )}
            <Simulador aoPedirAnalise={aoPedirAnalise} />
          </div>
        );
      })}
    </div>
  );
};

export default SimuladoresCredito;
