import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import '../styles/VendaBanner.css';

// Banner «Vender bem começa antes de publicar o anúncio» da homepage, por baixo
// dos imóveis (desenho e CSS do Carlos, 30/11/2026). O botão leva à página
// /vender; o Link respeita o idioma (/en/vender na versão inglesa).
const VendaBanner: React.FC = () => {
  const { t } = useTranslation();

  // O título vem das traduções com \n onde o Carlos quer as quebras de linha;
  // no telemóvel o CSS esconde os <br> e o texto corre seguido (daí o espaço
  // antes de cada <br>: sem ele as palavras ficavam coladas).
  const linhas = t('home.venda.titulo').split('\n');

  return (
    <section className="venda-banner" aria-labelledby="venda-banner-titulo">
      <div className="venda-conteudo">
        <p className="venda-destaque">{t('home.venda.destaque')}</p>

        <h2 id="venda-banner-titulo">
          {linhas.map((linha, i) => (
            <React.Fragment key={i}>
              {i > 0 && <>{' '}<br /></>}
              {linha}
            </React.Fragment>
          ))}
        </h2>

        <p className="venda-descricao">{t('home.venda.descricao')}</p>

        <Link to="/vender" className="venda-botao">
          {t('home.venda.botao')}
        </Link>
      </div>
    </section>
  );
};

export default VendaBanner;
