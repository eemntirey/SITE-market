from functools import wraps
from datetime import datetime
from flask import g
from flask_jwt_extended import verify_jwt_in_request, get_jwt_identity, get_jwt
from flask_jwt_extended.exceptions import (
    NoAuthorizationError,
    InvalidHeaderError,
    RevokedTokenError,
    JWTDecodeError,
)
from app import db
from app.models.tenant import Tenant
from app.models.utilisateur import Utilisateur
from app.models.abonnement import Abonnement, StatutAbonnement
from app.security.roles import is_super_admin
from app.security.plans import AVAILABLE_MODULES, LIMIT_KEYS, is_unlimited


def _get_tenant_from_claims_or_g():
    claims = get_jwt() or {}
    tenant = getattr(g, 'current_tenant', None)
    if tenant:
        return tenant
    tenant_id = claims.get('tenant_id')
    if isinstance(tenant_id, str) and tenant_id.isdigit():
        tenant_id = int(tenant_id)
    if not tenant_id:
        return None
    return db.session.get(Tenant, tenant_id)


def _get_unlimited_limits():
    return {key: -1 for key in LIMIT_KEYS}


def _get_all_modules():
    return list(AVAILABLE_MODULES)


def _get_tenant_context(tenant):
    """Résout le contexte complet (abonnement, limites, modules) pour un tenant.

    ACCÈS LIBRE : pas de limite d'abonnement, tous les modules accessibles.
    """
    if tenant is None:
        return None, _get_unlimited_limits(), _get_all_modules()

    return None, _get_unlimited_limits(), _get_all_modules()


def check_plan_limits(feature):
    """
    Décorateur vérifiant les limites du plan du tenant avant une action de création.

    ACCÈS LIBRE : ce décorateur ne bloque plus aucune action.
    Tous les utilisateurs authentifiés peuvent créer sans restriction d'abonnement.
    """
    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            return fn(*args, **kwargs)
        return wrapper
    return decorator


def is_admin_limit_reached(tenant):
    return False


def is_employee_limit_reached(tenant):
    return False


def check_admin_limit():
    """
    Décorateur vérifiant que le tenant n'a pas atteint la limite d'administrateurs.

    ACCÈS LIBRE : ce décorateur ne bloque plus aucune action.
    """
    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            return fn(*args, **kwargs)
        return wrapper
    return decorator


def require_module(module):
    """
    Décorateur vérifiant que le module est autorisé pour le tenant.

    ACCÈS LIBRE : ce décorateur ne bloque plus aucune action.
    """
    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            return fn(*args, **kwargs)
        return wrapper
    return decorator