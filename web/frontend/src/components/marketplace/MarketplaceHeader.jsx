// src/components/marketplace/MarketplaceHeader.jsx
//
// En-tête utilitaire B2B : marque, recherche large avec sélecteur
// Produits/Fournisseurs, actions rapides (RFQ, fournisseur, panier,
// connexion) et barre de navigation secondaire.
import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { authService } from '../../services/api';
import { QUICK_NAV, SEARCH_SCOPES } from '../../data/marketplaceMock';

const MarketplaceHeader = ({
  isAuthenticated,
  isUser,
  user,
  setUser,
  logout,
  totalItems,
  searchQuery,
  setSearchQuery,
  searchScope,
  setSearchScope,
  onSearchSubmit,
  onOpenRfq,
  onQuickNav,
}) => {
  const [showUserCartouche, setShowUserCartouche] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [nameForm, setNameForm] = useState({ prenom: '', nom: '' });
  const userMenuRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setShowUserCartouche(false);
        setEditingName(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const openUserMenu = () => {
    setShowUserCartouche(true);
    setEditingName(false);
    setNameForm({ prenom: user?.prenom || '', nom: user?.nom || '' });
  };

  const saveName = async () => {
    try {
      await authService.updateMe({ prenom: nameForm.prenom, nom: nameForm.nom });
      setUser((prev) => ({ ...prev, prenom: nameForm.prenom, nom: nameForm.nom }));
      setEditingName(false);
      toast.success('Profil mis à jour');
    } catch (err) {
      toast.error('Erreur lors de la mise à jour');
    }
  };

  const handleLogout = () => {
    logout();
    setShowUserCartouche(false);
    setEditingName(false);
  };

  return (
    <header className="mp-header">
      <div className="mp-header__main">
        <Link to="/" className="brand mp-header__brand">
          <span className="brand-icon">EP</span>
          <span className="brand-name">
            ERP Pro
            <span className="mp-header__brand-sub">Wholesale</span>
          </span>
        </Link>

        {/* Recherche centrale large */}
        <form className="mp-search" onSubmit={onSearchSubmit} role="search">
          <label className="mp-search__scope" htmlFor="mp-search-scope">
            <span className="mp-search__scope-label">Rechercher</span>
            <select
              id="mp-search-scope"
              value={searchScope}
              onChange={(e) => setSearchScope(e.target.value)}
            >
              {SEARCH_SCOPES.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
          </label>
          <input
            className="mp-search__input"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              searchScope === 'fournisseurs'
                ? 'Nom d’un grossiste, d’un fabricant, ville…'
                : 'Que cherchez-vous ? Ex. ciment CPJ 42.5, panneau solaire…'
            }
            aria-label="Rechercher sur la marketplace"
          />
          <button type="submit" className="mp-search__btn">
            <i className="ti ti-search" aria-hidden="true" />
            <span>Rechercher</span>
          </button>
        </form>

        {/* Actions rapides */}
        <div className="mp-header__actions">
          <button type="button" className="mp-action mp-action--rfq" onClick={onOpenRfq}>
            <i className="ti ti-file-analytics" aria-hidden="true" />
            <span className="mp-action__label">Demande de devis</span>
          </button>
          <Link to="/register/company" className="mp-action">
            <i className="ti ti-store" aria-hidden="true" />
            <span className="mp-action__label">Devenir fournisseur</span>
          </Link>

          {isAuthenticated && isUser && (
            <Link to="/mes-commandes" className="mp-action mp-action--orders">
              <i className="ti ti-receipt" aria-hidden="true" />
              <span className="mp-action__label">Commandes</span>
            </Link>
          )}

          <Link to="/cart" className="mp-action mp-action--cart" aria-label="Panier">
            <i className="ti ti-shopping-cart" aria-hidden="true" />
            <span className="mp-action__label">Panier</span>
            {totalItems > 0 && <span className="cart-badge">{totalItems}</span>}
          </Link>

          {isAuthenticated ? (
            isUser ? (
              <div className="user-cartouche-wrapper" ref={userMenuRef}>
                <button
                  type="button"
                  className="user-cartouche-trigger"
                  onClick={openUserMenu}
                  aria-haspopup="true"
                  aria-expanded={showUserCartouche}
                >
                  <span className="user-cartouche-avatar" aria-hidden="true">
                    {(user?.prenom?.[0] || 'U').toUpperCase()}
                  </span>
                  <span className="user-cartouche-greeting">
                    {user?.prenom || 'Utilisateur'}
                  </span>
                  <span className="user-cartouche-chevron" aria-hidden="true">▾</span>
                </button>

                {showUserCartouche && (
                  <div className="user-cartouche">
                    <div className="user-cartouche-header">
                      <div className="user-cartouche-avatar-large" aria-hidden="true">
                        {(user?.prenom?.[0] || 'U').toUpperCase()}
                      </div>
                      <div className="user-cartouche-meta">
                        {editingName ? (
                          <div className="user-cartouche-edit-form">
                            <input
                              type="text"
                              value={nameForm.prenom}
                              onChange={(e) => setNameForm((prev) => ({ ...prev, prenom: e.target.value }))}
                              placeholder="Prénom"
                              className="user-cartouche-input"
                            />
                            <input
                              type="text"
                              value={nameForm.nom}
                              onChange={(e) => setNameForm((prev) => ({ ...prev, nom: e.target.value }))}
                              placeholder="Nom"
                              className="user-cartouche-input"
                            />
                            <button type="button" className="user-cartouche-save" onClick={saveName}>
                              Enregistrer
                            </button>
                          </div>
                        ) : (
                          <>
                            <strong>{user?.prenom} {user?.nom}</strong>
                            <span>{user?.email}</span>
                            <button type="button" className="user-cartouche-edit" onClick={() => setEditingName(true)}>
                              Modifier mon nom
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="user-cartouche-footer">
                      <Link to="/mes-commandes" className="user-cartouche-orders">
                        Mes commandes
                      </Link>
                      <button type="button" className="user-cartouche-logout" onClick={handleLogout}>
                        Se déconnecter
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <Link to="/dashboard" className="mp-action mp-action--dashboard">
                <i className="ti ti-layout-dashboard" aria-hidden="true" />
                <span className="mp-action__label">Tableau de bord</span>
              </Link>
            )
          ) : (
            <>
              <Link to="/login" className="mp-action mp-action--login">
                <span className="mp-action__label">Connexion</span>
              </Link>
              <Link to="/register" className="mp-action mp-action--register">
                <span className="mp-action__label">S'inscrire</span>
              </Link>
            </>
          )}
        </div>
      </div>

      {/* Barre secondaire de navigation rapide */}
      <nav className="mp-subnav" aria-label="Navigation rapide">
        <div className="mp-subnav__inner">
          {QUICK_NAV.map((item) => (
            <button
              key={item.id}
              type="button"
              className="mp-subnav__link"
              onClick={() => onQuickNav(item)}
            >
              <i className={`ti ${item.icon}`} aria-hidden="true" />
              {item.label}
            </button>
          ))}
          <span className="mp-subnav__sep" aria-hidden="true" />
          <span className="mp-subnav__note">
            <i className="ti ti-truck-delivery" aria-hidden="true" />
            Livraison nationale — paiement PAPI, Mvola &amp; Orange Money
          </span>
        </div>
      </nav>
    </header>
  );
};

export default MarketplaceHeader;
