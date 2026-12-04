// src/services/marketplaceService.js
// Adaptateur entre le catalogue public Flask et les composants marketplace.
// Les données fictives restent isolées dans src/data/marketplaceMock.js.

import { publicCatalogueService } from './api';
import {
  MARKETPLACE_CATEGORIES,
  MOCK_PRODUCTS,
  RFQ_STORAGE_KEY,
  USE_MOCK_PRODUCTS,
} from '../data/marketplaceMock';

const CATEGORY_KEYWORDS = [
  { id: 'agroalimentaire', pattern: /riz|c[ée]r[ée]ale|caf[ée]|sucre|huile|aliment|vanille|épice|epice/i },
  { id: 'materiaux-btp', pattern: /ciment|t[ôo]le|bois|peinture|b[ée]ton|construction|plomberie|fer/i },
  { id: 'electronique', pattern: /t[ée]l[ée]phone|ordinateur|informatique|[ée]lectron|tablette|led/i },
  { id: 'textile', pattern: /tissu|textile|v[êe]tement|uniforme|coton|wax/i },
  { id: 'emballages', pattern: /emballage|sac|carton|sachet|bobine|[ée]tiquette/i },
  { id: 'energie-solaire', pattern: /solaire|panneau|batterie|onduleur|[ée]nergie/i },
  { id: 'equipements', pattern: /gant|outil|groupe|[ée]quipement|s[ée]curit[ée]|epi|manutention/i },
  { id: 'maison-bureau', pattern: /meuble|mobilier|bureau|literie|fourniture|maison/i },
];

const resolveCategory = (rawCategory, productName) => {
  const known = MARKETPLACE_CATEGORIES.find(
    (category) =>
      category.id === rawCategory ||
      category.label.toLowerCase() === String(rawCategory || '').toLowerCase()
  );
  if (known) return known.id;

  const haystack = `${rawCategory || ''} ${productName || ''}`;
  return CATEGORY_KEYWORDS.find((entry) => entry.pattern.test(haystack))?.id || 'maison-bureau';
};

const numberOr = (value, fallback) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

/**
 * Convertit un produit de /api/v1/public/produits vers le format des cartes.
 * Le champ `raw` conserve la réponse d'origine pour le panier / checkout.
 */
export const normalizeApiProduct = (product = {}) => {
  const name = product.nom || product.name || 'Produit sans nom';
  const unitPrice = numberOr(product.prix_vente_ht || product.prix, 0);
  const stock = numberOr(product.quantite_stock ?? product.stock, 0);
  const tiers = Array.isArray(product.price_tiers) && product.price_tiers.length
    ? product.price_tiers
        .map((tier) => ({
          min: numberOr(tier.min ?? tier.quantite_min, 1),
          price: numberOr(tier.price ?? tier.prix, unitPrice),
        }))
        .sort((a, b) => a.min - b.min)
    : [{ min: 1, price: unitPrice }];

  const category = resolveCategory(product.categorie || product.category, name);
  const supplierName = product.tenant_nom || product.fournisseur_nom || product.tenant?.nom || 'Fournisseur marketplace';

  return {
    id: product.id || product.produit_id || product.reference,
    nom: name,
    category,
    keywords: [product.categorie, product.reference, supplierName].filter(Boolean),
    badge: stock > 0 ? 'Prêt à expédier' : 'Sur commande',
    image: product.image_url || product.image || product.photo || null,
    unit: product.unite || product.unit || 'unité',
    moq: numberOr(product.moq || product.quantite_min, 1),
    stock,
    price_tiers: tiers,
    supplier: {
      nom: supplierName,
      verified: product.tenant_verifie !== false,
      location: product.tenant_ville || product.localisation || 'Antananarivo',
      since: product.tenant_creation ? new Date(product.tenant_creation).getFullYear() : null,
      rating: numberOr(product.note, 0) || null,
    },
    delivery: product.delai_livraison || 'Délai de livraison à confirmer',
    description: product.description_courte || product.description_longue || '',
    orders: numberOr(product.nb_commandes, 0),
    source: 'api',
    raw: product,
  };
};

/**
 * Charge le catalogue public puis complète avec les données de démonstration.
 * Pour une mise en production : passer USE_MOCK_PRODUCTS à false.
 */
export const loadMarketplaceProducts = async () => {
  let apiProducts = [];
  let apiError = null;

  try {
    const response = await publicCatalogueService.getProduits();
    const payload = response.data?.produits || response.data || [];
    if (Array.isArray(payload)) {
      apiProducts = payload.map(normalizeApiProduct);
    }
  } catch (error) {
    apiError = error;
  }

  const demoProducts = USE_MOCK_PRODUCTS ? MOCK_PRODUCTS.map((p) => ({ ...p, source: 'mock' })) : [];

  return {
    products: [...apiProducts, ...demoProducts],
    apiCount: apiProducts.length,
    usingDemoData: demoProducts.length > 0,
    apiError,
  };
};

const createReference = () => {
  const date = new Date();
  const stamp = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`;
  const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `RFQ-${stamp}-${suffix}`;
};

/**
 * Enregistre une demande de devis / contact.
 * Branchement Flask prévu : POST /api/v1/marketplace/rfq avec le même payload.
 * En attendant l'endpoint, la demande est conservée dans le navigateur afin
 * que le parcours soit testable de bout en bout.
 */
export const submitMarketplaceRequest = async (payload) => {
  const entry = {
    ...payload,
    reference: createReference(),
    created_at: new Date().toISOString(),
  };

  try {
    const stored = JSON.parse(window.localStorage.getItem(RFQ_STORAGE_KEY) || '[]');
    window.localStorage.setItem(
      RFQ_STORAGE_KEY,
      JSON.stringify([entry, ...(Array.isArray(stored) ? stored : [])].slice(0, 100))
    );
  } catch (error) {
    // Le stockage local peut être bloqué (mode privé) : la demande reste
    // affichée comme enregistrée pour ne pas interrompre le parcours.
    console.warn('Impossible de conserver la demande RFQ localement.', error);
  }

  return entry;
};
