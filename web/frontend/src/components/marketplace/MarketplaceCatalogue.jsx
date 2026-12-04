// src/components/marketplace/MarketplaceCatalogue.jsx
import React from 'react';
import { Link } from 'react-router-dom';
import { MARKETPLACE_CATEGORIES } from '../../data/marketplaceMock';
import MarketplaceProductCard from './MarketplaceProductCard';

const QUICK_FILTER_LABELS = {
  verified: 'Grossistes vérifiés',
  ready: 'Prêt à expédier',
  wholesale: 'Offres en gros',
};

const MarketplaceCatalogue = ({
  sectionRef,
  products,
  visibleCount,
  loading,
  error,
  searchTerm,
  searchScope,
  category,
  sortBy,
  quickFilter,
  usingDemoData,
  onSearchTermChange,
  onCategoryChange,
  onSortChange,
  onResetFilters,
  onOrder,
  onContact,
  onLoadMore,
}) => {
  const activeCategory = MARKETPLACE_CATEGORIES.find((entry) => entry.id === category);
  const visibleProducts = products.slice(0, visibleCount);
  const showEmpty = !loading && products.length === 0;

  return (
    <section className="mkt-catalogue" id="catalogue" ref={sectionRef}>
      <div className="mkt-container">
        <div className="mkt-section-head mkt-section-head--row">
          <div>
            <span className="mkt-tag">Catalogue B2B</span>
            <h2>Produits disponibles en gros</h2>
            <p>
              Prix par palier, MOQ et fournisseurs vérifiés : comparez avant de commander.
            </p>
          </div>
          <Link to="/catalogue" className="mkt-link-arrow">
            Voir tout le catalogue
            <i className="ti ti-arrow-right" aria-hidden="true" />
          </Link>
        </div>

        <div className="mkt-filters">
          <div className="mkt-filters__search">
            <i className="ti ti-search" aria-hidden="true" />
            <input
              type="search"
              value={searchTerm}
              onChange={(event) => onSearchTermChange(event.target.value)}
              placeholder={
                searchScope === 'suppliers'
                  ? 'Rechercher un fournisseur, une ville…'
                  : 'Rechercher un produit, une référence…'
              }
              aria-label="Rechercher dans le catalogue"
            />
            {searchTerm && (
              <button
                type="button"
                className="mkt-filters__clear"
                onClick={() => onSearchTermChange('')}
                aria-label="Effacer la recherche"
              >
                <i className="ti ti-x" aria-hidden="true" />
              </button>
            )}
          </div>

          <label className="mkt-select">
            <i className="ti ti-layout-grid" aria-hidden="true" />
            <select
              value={category}
              onChange={(event) => onCategoryChange(event.target.value)}
              aria-label="Filtrer par catégorie"
            >
              <option value="all">Toutes les catégories</option>
              {MARKETPLACE_CATEGORIES.map((entry) => (
                <option key={entry.id} value={entry.id}>{entry.label}</option>
              ))}
            </select>
            <i className="ti ti-chevron-down mkt-select__chevron" aria-hidden="true" />
          </label>

          <label className="mkt-select">
            <i className="ti ti-arrows-sort" aria-hidden="true" />
            <select
              value={sortBy}
              onChange={(event) => onSortChange(event.target.value)}
              aria-label="Trier les produits"
            >
              <option value="relevance">Tri : pertinence</option>
              <option value="price-asc">Prix croissant</option>
              <option value="price-desc">Prix décroissant</option>
              <option value="moq-asc">MOQ le plus bas</option>
            </select>
            <i className="ti ti-chevron-down mkt-select__chevron" aria-hidden="true" />
          </label>
        </div>

        {(activeCategory || quickFilter !== 'all' || searchTerm) && (
          <div className="mkt-filters__active">
            {activeCategory && (
              <span className="mkt-chip">
                <i className="ti ti-layout-grid" aria-hidden="true" />
                {activeCategory.label}
              </span>
            )}
            {quickFilter !== 'all' && (
              <span className="mkt-chip mkt-chip--gold">
                <i className="ti ti-filter" aria-hidden="true" />
                {QUICK_FILTER_LABELS[quickFilter]}
              </span>
            )}
            {searchTerm && (
              <span className="mkt-chip">
                <i className="ti ti-search" aria-hidden="true" />
                « {searchTerm} »
              </span>
            )}
            <button type="button" className="mkt-filters__reset" onClick={onResetFilters}>
              Tout effacer
            </button>
          </div>
        )}

        <div className="mkt-results-bar">
          <span>
            <strong>{products.length}</strong> produit{products.length > 1 ? 's' : ''} disponible{products.length > 1 ? 's' : ''}
          </span>
          {loading && <span className="mkt-results-bar__loading">Actualisation du catalogue…</span>}
        </div>

        {error && (
          <div className="mkt-alert">
            <i className="ti ti-alert-triangle" aria-hidden="true" />
            <div>
              <strong>Catalogue temporairement indisponible.</strong>
              <span>Les offres de démonstration restent consultables ci-dessous.</span>
            </div>
          </div>
        )}

        {showEmpty && (
          <div className="mkt-empty">
            <span className="mkt-empty__icon" aria-hidden="true">
              <i className="ti ti-package-off" />
            </span>
            <h3>Aucun produit ne correspond à votre recherche.</h3>
            <p>Élargissez la catégorie ou réinitialisez les filtres pour retrouver les offres grossistes.</p>
            <button type="button" className="mkt-btn mkt-btn--primary mkt-btn--sm" onClick={onResetFilters}>
              Réinitialiser les filtres
            </button>
          </div>
        )}

        {visibleProducts.length > 0 && (
          <>
            <div className="mkt-product-grid">
              {visibleProducts.map((product) => (
                <MarketplaceProductCard
                  key={product.id}
                  product={product}
                  onOrder={onOrder}
                  onContact={onContact}
                />
              ))}
            </div>

            {products.length > visibleCount && (
              <div className="mkt-load-more">
                <button type="button" className="mkt-btn mkt-btn--outline-dark" onClick={onLoadMore}>
                  Afficher plus de produits
                  <i className="ti ti-chevron-down" aria-hidden="true" />
                </button>
                <span>{visibleProducts.length} sur {products.length}</span>
              </div>
            )}
          </>
        )}

        {usingDemoData && (
          <p className="mkt-demo-note">
            <i className="ti ti-info-circle" aria-hidden="true" />
            Données et visuels de démonstration. Les produits publiés par vos fournisseurs
            via l’API ERP remplaceront automatiquement ce catalogue.
          </p>
        )}
      </div>
    </section>
  );
};

export default MarketplaceCatalogue;
