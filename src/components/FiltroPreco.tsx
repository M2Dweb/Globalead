import React from 'react';
import Slider from 'rc-slider';
import 'rc-slider/assets/index.css';
import { PRECO_MAX, PRECO_MIN, PRECO_PASSO } from '../lib/filtrosImoveis';

/**
 * A barra do preço (de 0 € a 5 M €, de 10 000 em 10 000), com os dois limites. É a mesma nos filtros da listagem de imóveis e
 * na pesquisa da página inicial, para o intervalo ser sempre igual. rotulos: os nomes dos dois limites, para leitores de ecrã.
 */
const FiltroPreco: React.FC<{ valor: [number, number]; mudar: (v: [number, number]) => void; rotulos?: [string, string] }> = ({
  valor, mudar, rotulos
}) => (
  <div className="px-2 py-4">
    <Slider
      range
      min={PRECO_MIN}
      max={PRECO_MAX}
      step={PRECO_PASSO}
      value={valor}
      onChange={v => Array.isArray(v) && mudar([v[0], v[1]])}
      ariaLabelForHandle={rotulos}
      trackStyle={[{ backgroundColor: '#79b2e9' }]}
      handleStyle={[
        { borderColor: '#79b2e9', backgroundColor: '#79b2e9' },
        { borderColor: '#79b2e9', backgroundColor: '#79b2e9' }
      ]}
      railStyle={{ backgroundColor: '#e5e7eb' }}
    />
    <div className="flex justify-between text-xs text-gray-500 mt-2">
      <span>€0</span>
      <span>€5M</span>
    </div>
  </div>
);

export default FiltroPreco;
