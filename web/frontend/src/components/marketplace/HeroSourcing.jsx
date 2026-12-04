// src/components/marketplace/HeroSourcing.jsx
//
// Hero orienté sourcing B2B + bandeau de réassurance.
// Contraste : titre blanc #FFFFFF sur fond sombre, accent doré plein
// (jamais de texte transparent) pour rester lisible à tous les ratios.
import React from 'react';
import { POPULAR_TAGS, TRUST_ITEMS } from '../../data/marketplaceMock';

const HeroSourcing = ({ onTagClick, onOpenRfq, onScrollToCatalog }) => (
  <>
    <section className="mp-hero" aria-labelledby="mp-hero-title">
      <div className="mp-hero__bg" aria-hidden="true">
        <span className="mp-hero__orb mp-hero__orb--1" />
        <span className="mp-hero__orb mp-hero__orb--2" />
        <span className="mp-hero__orb mp-hero__orb--3" />
      </div>

      <div className="mp-hero__inner">
        <span className="mp-hero__badge">
          <i className="ti ti-sparkles" aria-hidden="true" />
          Marketplace B2B — grossistes, fabricants & acheteurs pros à Madagascar
        </span>

        <h1 className="mp-hero__title" id="mp-hero-title">
          Achetez en gros,{' '}
          <span className="mp-hero__title-accent">directement auprès des fabricants</span>{' '}
          et grossistes vérifiés
        </h1>

        <p className="mp-hero__subtitle">
          Comparez les tarifs dégressifs, négociez vos MOQ et commandez en Ariary
          auprès de fournisseurs malgaches vérifiés. Le tout, avec la gestion ERP
          intégrée pour piloter stocks, devis et commandes.
        </p>

        <div className="mp-hero__tags" role="list" aria-label="Recherches populaires">
          <span className="mp-hero__tags-label">Populaire :</span>
          {POPULAR_TAGS.map((tag) => (
            <button
              key={tag}
              type="button"
              role="listitem"
              className="mp-hero__tag"
              onClick={() => onTagClick(tag)}
            >
              {tag}
            </button>
          ))}
        </div>

        <div className="mp-hero__actions">
          <button type="button" className="vit-btn vit-btn--primary vit-btn--lg" onClick={onOpenRfq}>
            <i className="ti ti-file-analytics" aria-hidden="true" />
            Publier une demande de devis (RFQ)
          </button>
          <button type="button" className="vit-btn vit-btn--outline vit-btn--lg" onClick={onScrollToCatalog}>
            <i className="ti ti-layout-grid" aria-hidden="true" />
            Explorer le catalogue
          </button>
        </div>

        <p className="mp-hero__note">
          <i className="ti ti-shield-check" aria-hidden="true" />
          Paiement PAPI / Mvola / Orange Money — livraison dans toutes les régions
        </p>
      </div>
    </section>

    {/* Bandeau de réassurance B2B */}
    <section className="mp-trust" aria-label="Nos engagements">
      <div className="mp-trust__inner">
        {TRUST_ITEMS.map((item) => (
          <div className="mp-trust__item" key={item.title}>
            <span className="mp-trust__icon" aria-hidden="true">
              <i className={`ti ${item.icon}`} />
            </span>
            <span className="mp-trust__text">
              <strong>{item.title}</strong>
              <small>{item.desc}</small>
            </span>
          </div>
        ))}
      </div>
    </section>
  </>
);

export default HeroSourcing;
