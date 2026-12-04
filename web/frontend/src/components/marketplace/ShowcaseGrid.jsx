// src/components/marketplace/ShowcaseGrid.jsx
//
// Grille de navigation 3 colonnes façon Alibaba :
//   - 25% : catégories avec sous-catégories au survol / clic
//   - 50% : carrousel promotionnel (arrivages & offres grossistes)
//   - 25% : carte acheteur rapide + ouverture du formulaire RFQ
import React, { useCallback, useEffect, useState } from 'react';
import {
  BUYER_HIGHLIGHTS,
  CATEGORIES,
  PAYMENT_METHODS,
  PROMO_BANNERS,
} from '../../data/marketplaceMock';

const ShowcaseGrid = ({ onCategorySelect, onOpenRfq }) => {
  const [openCategory, setOpenCategory] = useState(CATEGORIES[0].id);
  const [slideIndex, setSlideIndex] = useState(0);

  const nextSlide = useCallback(() => {
    setSlideIndex((i) => (i + 1) % PROMO_BANNERS.length);
  }, []);

  const prevSlide = useCallback(() => {
    setSlideIndex((i) => (i - 1 + PROMO_BANNERS.length) % PROMO_BANNERS.length);
  }, []);

  // Défilement automatique du carrousel (suspendu si l'utilisateur préfère
  // les animations réduites).
  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return undefined;
    const id = setInterval(nextSlide, 6000);
    return () => clearInterval(id);
  }, [nextSlide]);

  const slide = PROMO_BANNERS[slideIndex];

  return (
    <section className="mp-showcase" id="showcase" aria-label="Explorer la marketplace">
      <div className="mp-showcase__grid">
        {/* ── Colonne gauche : catégories ── */}
        <aside className="mp-cats" aria-label="Catégories de produits">
          <div className="mp-cats__head">
            <i className="ti ti-layout-grid" aria-hidden="true" />
            Catégories
          </div>
          <ul className="mp-cats__list">
            {CATEGORIES.map((cat) => {
              const isOpen = openCategory === cat.id;
              return (
                <li key={cat.id} className={`mp-cats__item${isOpen ? ' is-open' : ''}`}>
                  <button
                    type="button"
                    className="mp-cats__btn"
                    aria-expanded={isOpen}
                    onClick={() => {
                      setOpenCategory(isOpen ? null : cat.id);
                      onCategorySelect(cat.id, cat.label);
                    }}
                  >
                    <i className={`ti ${cat.icon}`} aria-hidden="true" />
                    <span className="mp-cats__label">{cat.label}</span>
                    <i className="ti ti-chevron-right mp-cats__chevron" aria-hidden="true" />
                  </button>
                  <ul className="mp-cats__sub">
                    {cat.subcategories.map((sub) => (
                      <li key={sub.label}>
                        <button
                          type="button"
                          className="mp-cats__sublink"
                          onClick={() => onCategorySelect(cat.id, `${cat.label} › ${sub.label}`)}
                        >
                          <span>{sub.label}</span>
                          <small>{sub.count}</small>
                        </button>
                      </li>
                    ))}
                  </ul>
                </li>
              );
            })}
          </ul>
        </aside>

        {/* ── Colonne centrale : carrousel ── */}
        <div className="mp-banners" aria-roledescription="carousel">
          <article
            className="mp-banners__slide"
            style={{ backgroundImage: `linear-gradient(135deg, ${slide.from} 0%, ${slide.to} 100%)` }}
          >
            <div className="mp-banners__content">
              <span className="mp-banners__eyebrow">{slide.eyebrow}</span>
              <h2 className="mp-banners__title">{slide.title}</h2>
              <p className="mp-banners__subtitle">{slide.subtitle}</p>
              <button type="button" className="vit-btn vit-btn--primary" onClick={() => onCategorySelect(null, slide.cta)}>
                {slide.cta}
                <i className="ti ti-arrow-right" aria-hidden="true" />
              </button>
            </div>
            <span className="mp-banners__icon" aria-hidden="true">
              <i className={`ti ${slide.icon}`} />
            </span>
          </article>

          <div className="mp-banners__nav">
            <button type="button" className="mp-banners__arrow" onClick={prevSlide} aria-label="Bannière précédente">
              <i className="ti ti-chevron-left" aria-hidden="true" />
            </button>
            <div className="mp-banners__dots">
              {PROMO_BANNERS.map((b, i) => (
                <button
                  key={b.id}
                  type="button"
                  className={`mp-banners__dot${i === slideIndex ? ' is-active' : ''}`}
                  onClick={() => setSlideIndex(i)}
                  aria-label={`Bannière ${i + 1}`}
                  aria-current={i === slideIndex}
                />
              ))}
            </div>
            <button type="button" className="mp-banners__arrow" onClick={nextSlide} aria-label="Bannière suivante">
              <i className="ti ti-chevron-right" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* ── Colonne droite : carte acheteur ── */}
        <aside className="mp-buyer" aria-label="Espace acheteur">
          <div className="mp-buyer__head">
            <span className="mp-buyer__avatar" aria-hidden="true">
              <i className="ti ti-user-search" />
            </span>
            <div>
              <h2 className="mp-buyer__title">Espace acheteur</h2>
              <p className="mp-buyer__subtitle">Trouvez le bon fournisseur, au bon prix.</p>
            </div>
          </div>

          <ul className="mp-buyer__highlights">
            {BUYER_HIGHLIGHTS.map((h) => (
              <li key={h.label}>
                <i className={`ti ${h.icon}`} aria-hidden="true" />
                <span className="mp-buyer__value">{h.value}</span>
                <span className="mp-buyer__label">{h.label}</span>
              </li>
            ))}
          </ul>

          <button type="button" className="mp-buyer__cta vit-btn vit-btn--primary" onClick={onOpenRfq}>
            <i className="ti ti-file-analytics" aria-hidden="true" />
            Publier une demande de devis (RFQ)
          </button>
          <p className="mp-buyer__hint">
            Décrivez votre besoin : quantité, budget, ville de livraison. Les
            fournisseurs vérifiés vous répondent en quelques heures.
          </p>

          <div className="mp-buyer__payments">
            <span className="mp-buyer__payments-label">Paiement sécurisé</span>
            <div className="mp-buyer__payments-list">
              {PAYMENT_METHODS.map((p) => (
                <span className="mp-pay-chip" key={p}>{p}</span>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
};

export default ShowcaseGrid;
