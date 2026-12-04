// src/components/marketplace/PromoCarousel.jsx
import React, { useEffect, useState } from 'react';
import { PROMO_SLIDES } from '../../data/marketplaceMock';

const AUTO_ROTATE_MS = 6500;

const PromoCarousel = ({ onSelectCategory }) => {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || PROMO_SLIDES.length < 2) return undefined;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return undefined;

    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % PROMO_SLIDES.length);
    }, AUTO_ROTATE_MS);

    return () => window.clearInterval(timer);
  }, [paused]);

  const goTo = (nextIndex) => {
    setIndex((nextIndex + PROMO_SLIDES.length) % PROMO_SLIDES.length);
  };

  const slide = PROMO_SLIDES[index];

  return (
    <section
      className="mkt-promo"
      aria-roledescription="carrousel"
      aria-label="Arrivages et offres grossistes"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <article className="mkt-promo__slide" key={slide.id}>
        <img className="mkt-promo__image" src={slide.image} alt="" loading={index === 0 ? 'eager' : 'lazy'} />
        <div className="mkt-promo__overlay" aria-hidden="true" />

        <div className="mkt-promo__content">
          <span className="mkt-promo__tag">
            <i className="ti ti-discount-2" aria-hidden="true" />
            {slide.tag}
          </span>
          <h2>{slide.title}</h2>
          <p>{slide.desc}</p>
          <button
            type="button"
            className="mkt-btn mkt-btn--light mkt-btn--sm"
            onClick={() => onSelectCategory(slide.category)}
          >
            {slide.cta}
            <i className="ti ti-arrow-right" aria-hidden="true" />
          </button>
        </div>

        <div className="mkt-promo__nav">
          <button type="button" onClick={() => goTo(index - 1)} aria-label="Offre précédente">
            <i className="ti ti-chevron-left" aria-hidden="true" />
          </button>
          <button type="button" onClick={() => goTo(index + 1)} aria-label="Offre suivante">
            <i className="ti ti-chevron-right" aria-hidden="true" />
          </button>
        </div>

        <span className="mkt-promo__count">
          {String(index + 1).padStart(2, '0')} / {String(PROMO_SLIDES.length).padStart(2, '0')}
        </span>

        <div className="mkt-promo__dots" role="tablist" aria-label="Choisir une offre">
          {PROMO_SLIDES.map((entry, dotIndex) => (
            <button
              type="button"
              key={entry.id}
              className={dotIndex === index ? 'is-active' : ''}
              onClick={() => goTo(dotIndex)}
              aria-label={entry.tag}
              aria-selected={dotIndex === index}
              role="tab"
            />
          ))}
        </div>
      </article>
    </section>
  );
};

export default PromoCarousel;
