
// shared/contexts/AuthContext.jsx
// Contexte d'authentification unique pour web et desktop.
// Le build web importe ce fichier depuis shared/, le build desktop aussi.

import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';
import { toast } from 'react-toastify';
import { authService } from '../services/api';
import { authStorage, AUTH_KEYS } from '../storage/authStorage';
import { runMigration } from '../utils/migrateLocalStorage';

export const AuthContext = createContext();

export const useAuth = () => {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }

    return context;
};

export const AuthProvider = ({ children, fetchSubscriptionOnInit = true }) => {
    const [user, setUser] = useState(null);
    const [tenant, setTenant] = useState(null);
    const [loading, setLoading] = useState(true);
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [subscription, setSubscription] = useState(null);

    useEffect(() => {
        const handleForcedLogout = () => {
            setUser(null);
            setTenant(null);
            setIsAuthenticated(false);
            setSubscription(null);
        };

        window.addEventListener('auth:logout', handleForcedLogout);

        return () => {
            window.removeEventListener('auth:logout', handleForcedLogout);
        };
    }, []);

    useEffect(() => {
        const token = authStorage.getAccessToken();
        const userData = authStorage.getUser();
        const tenantData = authStorage.getTenant();

        if (token && userData) {
            try {
                setUser(userData);
                setIsAuthenticated(true);

                if (tenantData) {
                    setTenant(tenantData);
                }

                authStorage.remove(AUTH_KEYS.SUBSCRIPTION);
            } catch (error) {
                authStorage.clear();
                setUser(null);
                setTenant(null);
                setSubscription(null);
                setIsAuthenticated(false);
            }
        } else {
            setUser(null);
            setTenant(null);
            setSubscription(null);
            setIsAuthenticated(false);
        }

        setLoading(false);
    }, []);

    useEffect(() => {
        runMigration().catch(() => {
            // migration silencieuse
        });
    }, []);

    const getRedirectPath = (userData) => {
        if (!userData) return '/login';

        const role = (userData.role || '').toLowerCase();
        const hasTenant = !!userData.tenant_id || !!userData.tenant?.id;

        if (role === 'super_admin') {
            return '/super-admin';
        }

        if (['admin', 'manager', 'sales', 'stock', 'accountant'].includes(role) || hasTenant) {
            return '/dashboard';
        }

        if (role === 'user') {
            return '/';
        }

        return '/dashboard';
    };

    const register = async (payload) => {
        try {
            setLoading(true);

            const response = await authService.register(payload);
            const { access_token, refresh_token, user: userData, tenant: tenantData } = response.data || {};

            if (!access_token || !userData) {
                throw new Error("Réponse d'inscription invalide (tokens manquants)");
            }

            authStorage.setAccessToken(access_token);
            if (refresh_token) {
                authStorage.setRefreshToken(refresh_token);
            }
            authStorage.setUser(userData);
            if (tenantData) {
                authStorage.setTenant(tenantData);
                setTenant(tenantData);
            }

            setUser(userData);
            setIsAuthenticated(true);

            if (fetchSubscriptionOnInit && (tenantData || userData?.tenant_id)) {
                await fetchSubscriptionStatus();
            }

            toast.success('Compte créé avec succès !');

            return {
                success: true,
                user: userData,
                redirectPath: getRedirectPath(userData),
            };
        } catch (error) {
            console.error('Erreur inscription:', error);
            const message =
                error.response?.data?.message ||
                error.message ||
                'Erreur lors de la création du compte';
            toast.error(message);
            return { success: false, error: message };
        } finally {
            setLoading(false);
        }
    };

    const login = async (email, password) => {
        try {
            setLoading(true);

            const response = await authService.login({
                username: email,
                password: password,
            });

            const {
                access_token,
                refresh_token,
                user: userData,
                tenant: tenantData,
            } = response.data || {};

            if (!access_token) {
                throw new Error('Le serveur a répondu sans access_token');
            }

            if (!userData) {
                throw new Error('Le serveur a répondu sans données utilisateur');
            }

            authStorage.setAccessToken(access_token);

            if (refresh_token) {
                authStorage.setRefreshToken(refresh_token);
            }

            authStorage.setUser(userData);

            if (tenantData) {
                authStorage.setTenant(tenantData);
            }

            setUser(userData);
            setTenant(tenantData || null);
            setIsAuthenticated(true);

            const redirectPath = getRedirectPath(userData);

            if (fetchSubscriptionOnInit && (tenantData || userData?.tenant_id)) {
                await fetchSubscriptionStatus();
            }

            toast.success('Connexion réussie !');

            return {
                success: true,
                user: userData,
                redirectPath,
            };

        } catch (error) {
            console.error('Erreur login:', error);
            console.error('Réponse erreur:', error.response?.data);

            const message =
                error.response?.data?.message ||
                error.response?.data?.error ||
                error.message ||
                'Erreur de connexion';

            toast.error(message);

            authStorage.clear();

            setUser(null);
            setTenant(null);
            setSubscription(null);
            setIsAuthenticated(false);

            return {
                success: false,
                error: message,
            };

        } finally {
            setLoading(false);
        }
    };

    const logout = async () => {
        try {
            await authService.logout();
        } catch {
            // Silencieux : le logout backend peut échouer si le token est déjà expiré
        }

        authStorage.clear();

        setUser(null);
        setTenant(null);
        setSubscription(null);
        setIsAuthenticated(false);

        toast.info('Déconnexion réussie');
    };

    const fetchSubscriptionStatus = useCallback(async () => {
        setSubscription(null);
        authStorage.remove(AUTH_KEYS.SUBSCRIPTION);
        return null;
    }, []);

    const getAllowedModules = () => {
        return null;
    };

    const hasPermission = (permission) => {
        if (!user) {
            return false;
        }
        if ((user.role || '').toLowerCase() === 'super_admin') {
            return true;
        }
        if ((user.tenant_id || user.tenant?.id) && permission !== 'super_admin.access') {
            return true;
        }
        if (!user.permissions) return false;

        return user.permissions.includes(permission);
    };

    const hasRole = (role) => {
        if (!user) {
            return false;
        }

        return (user.role || '').toLowerCase() === String(role).toLowerCase();
    };

    const value = {
        user,
        setUser,
        tenant,
        setTenant,
        loading,
        isAuthenticated,
        subscription,
        setSubscription,
        login,
        register,
        logout,
        hasPermission,
        hasRole,
        getRedirectPath,
        fetchSubscriptionStatus,
        getAllowedModules,
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};
