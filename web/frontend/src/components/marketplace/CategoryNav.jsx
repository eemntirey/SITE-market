// src/components/marketplace/CategoryNav.jsx
import React, { useEffect, useState } from 'react';

const CategoryNav = ({
  categories,
  activeCategory,
  onSelectCategory,
  onSelectSub,
  onReset,
}) => {
  const [expanded, setExpanded] = useState(activeCategory || categories[0]?.id);

  useEffect(() => {
    if (activeCategory && activeCategory !== 'all') {
      setExpanded(activeCategory);
    }
  }, [activeCategory]);

  return (
    <aside className="mkt-card mkt-categories" id="categories" aria-label="Catégories de produits">
      <div className="mkt-card__head">
        <h2>Toutes les catégories</h2>
        <button type="button" className="mkt-link-btn" onClick={onReset}>
          Tout voir
        </button>
      </div>

      <ul className="mkt-categories__list">
        {categories.map((category) => {
          const isOpen = expanded === category.id;
          const isActive = activeCategory === category.id;

          return (
            <li key={category.id}>
              <button
                type="button"
                className={`mkt-cat${isActive ? ' is-active' : ''}${isOpen ? ' is-open' : ''}`}
                onMouseEnter={() => setExpanded(category.id)}
                onFocus={() => setExpanded(category.id)}
                onClick={() => {
                  setExpanded(isOpen ? null : category.id);
                  onSelectCategory(category.id);
                }}
                aria-expanded={isOpen}
              >
                <span className="mkt-cat__icon" aria-hidden="true">
                  <i className={`ti ${category.icon}`} />
                </span>
                <span className="mkt-cat__label">{category.label}</span>
                <i className="ti ti-chevron-down mkt-cat__chevron" aria-hidden="true" />
              </button>

              {isOpen && (
                <ul className="mkt-cat__subs">
                  {category.subs.map((sub) => (
                    <li key={sub}>
                      <button type="button" onClick={() => onSelectSub(category.id, sub)}>
                        {sub}
                        <i className="ti ti-arrow-up-right" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>

      <div className="mkt-categories__foot">
        <i className="ti ti-sparkles" aria-hidden="true" />
        <span>{categories.length} univers · 12 000+ références grossistes</span>
      </div>
    </aside>
  );
};

export default CategoryNav;
