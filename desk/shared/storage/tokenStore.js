// shared/storage/tokenStore.js
// Point unique de vérité pour les jetons + données de session.
// Identique pour web et desktop : la logique de vérification/rafraîchissement
// (voir contexts/AuthContext) est la même. Seul le support physique diffère
// (localStorage web vs safeStorage desktop), abstrait par storageAdapter.
//
// Rétro-compatible : lit/écrit AUSSI les clés legacy ('access_token', 'user'...)
// afin de ne pas invalider les sessions existantes pendant la migration.

import { getString, setString, removeKey, readJSON, writeJSON } from './storageAdapter';

const NEW = {
  access: 'erp.auth.access_token',
  refresh: 'erp.auth.refresh_token',
  user: 'erp.auth.user',
  tenant: 'erp.auth.tenant',
};
const LEGACY = {
  access: 'access_token',
  refresh: 'refresh_token',
  user: 'user',
  tenant: 'tenant',
};

export const tokenStore = {
  getAccessToken: () => getString(NEW.access) || getString(LEGACY.access),
  getRefreshToken: () => getString(NEW.refresh) || getString(LEGACY.refresh),

  setTokens: ({ access_token, refresh_token }) => {
    if (access_token) {
      setString(NEW.access, access_token);
      setString(LEGACY.access, access_token);
    }
    if (refresh_token) {
      setString(NEW.refresh, refresh_token);
      setString(LEGACY.refresh, refresh_token);
    }
  },

  setSession: ({ access_token, refresh_token, user, tenant }) => {
    tokenStore.setTokens({ access_token, refresh_token });
    if (user) {
      const u = JSON.stringify(user);
      setString(NEW.user, u);
      setString(LEGACY.user, u);
    }
    if (tenant) {
      const t = JSON.stringify(tenant);
      setString(NEW.tenant, t);
      setString(LEGACY.tenant, t);
    }
  },

  getUser: () => readJSON(NEW.user) || readJSON(LEGACY.user),
  getTenant: () => readJSON(NEW.tenant) || readJSON(LEGACY.tenant),

  clear: () => {
    Object.values(NEW).forEach(removeKey);
    Object.values(LEGACY).forEach(removeKey);
  },
};

export default tokenStore;
