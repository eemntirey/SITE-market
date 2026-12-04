from tests._db_utils import test_database_url
import pytest
from datetime import datetime, timedelta

from app import create_app, db
from app.models.tenant import Tenant, StatutTenant
from app.models.utilisateur import Utilisateur, Role, StatutUtilisateur
from app.models.abonnement import Abonnement, StatutAbonnement
from app.models.employe import Employe
from app.models.stagiaire import Stagiaire
from app.security.auth import hash_password
from app.security.plans import resolve_limits, resolve_modules, admin_limit


@pytest.fixture(autouse=True)
def app(monkeypatch):
    monkeypatch.setenv('DATABASE_URL', test_database_url())
    monkeypatch.setenv('JWT_SECRET_KEY', 'test-secret')
    monkeypatch.setenv('SECRET_KEY', 'test-secret')
    app = create_app()
    app.config['TESTING'] = True
    with app.app_context():
        db.create_all()
        # Ces tests valident les limites du MODE COMMERCIAL (toggle ACTIF) :
        # les quotas, modules et permissions restreints ne s'appliquent que
        # lorsque l'abonnement est actif (en mode dÃ©couverte ils sont levÃ©s).
        from app.models.platform_config import PlatformConfig
        cfg = PlatformConfig.get_config()
        cfg.is_subscription_active = True
        db.session.commit()
        yield app
        db.drop_all()


def _make_tenant_with_abonnement(plan='pro', max_admins=2, max_employees=3, max_interns=1, modules='rh,stocks,produits'):
    tenant = Tenant(
        nom='Tenant Test',
        slug='tenant-test',
        statut=StatutTenant.ACTIF,
        plan=plan,
    )
    db.session.add(tenant)
    db.session.flush()
    abonnement = Abonnement(
        tenant_id=tenant.id,
        montant=100.0,
        plan=plan,
        date_debut=datetime.utcnow(),
        date_fin=datetime.utcnow() + timedelta(days=30),
        statut=StatutAbonnement.ACTIF,
        max_admins=max_admins,
        max_employees=max_employees,
        max_interns=max_interns,
        modules=modules,
    )
    db.session.add(abonnement)
    admin = Utilisateur(
        username='admin',
        email='admin@test.mg',
        password_hash=hash_password('Admin123!'),
        role=Role.ADMIN,
        statut=StatutUtilisateur.ACTIF,
        tenant_id=tenant.id,
    )
    db.session.add(admin)
    db.session.commit()
    return tenant, admin


def _login(client, username, password, tenant_slug=None):
    payload = {'username': username, 'password': password}
    if tenant_slug:
        payload['tenant_slug'] = tenant_slug
    r = client.post('/api/v1/auth/login', json=payload)
    assert r.status_code == 200, r.get_json()
    return {'Authorization': 'Bearer ' + r.get_json()['access_token']}


class TestAdminLimits:
    def test_can_create_admins_beyond_plan_limit(self, app):
        tenant, admin = _make_tenant_with_abonnement(max_admins=1)
        client = app.test_client()
        headers = _login(client, 'admin', 'Admin123!', 'tenant-test')

        r = client.post('/api/v1/users', headers=headers,
                        json={'username': 'admin2', 'email': 'admin2@test.mg',
                              'password': 'Pass123!', 'role': 'admin', 'statut': 'actif'})
        assert r.status_code == 201, r.get_json()

    def test_can_create_admin_under_limit(self, app):
        tenant, admin = _make_tenant_with_abonnement(max_admins=2)
        client = app.test_client()
        headers = _login(client, 'admin', 'Admin123!', 'tenant-test')

        r = client.post('/api/v1/users', headers=headers,
                        json={'username': 'admin2', 'email': 'admin2@test.mg',
                              'password': 'Pass123!', 'role': 'admin', 'statut': 'actif'})
        assert r.status_code == 201, r.get_json()

    def test_super_admin_bypasses_admin_limit(self, app):
        tenant, admin = _make_tenant_with_abonnement(max_admins=1)
        super_admin = Utilisateur(
            username='super',
            email='super@x.mg',
            password_hash=hash_password('Super123!'),
            role=Role.SUPER_ADMIN,
            statut=StatutUtilisateur.ACTIF,
        )
        db.session.add(super_admin)
        db.session.commit()
        client = app.test_client()
        headers = _login(client, 'super', 'Super123!')

        r = client.post('/api/v1/users', headers=headers,
                        json={'username': 'admin2', 'email': 'admin2@test.mg',
                              'password': 'Pass123!', 'role': 'admin', 'statut': 'actif',
                              'tenant_id': tenant.id})
        assert r.status_code == 201, r.get_json()


class TestEmployeeLimits:
    def test_can_create_employees_beyond_plan_limit(self, app):
        tenant, admin = _make_tenant_with_abonnement(max_employees=2)
        client = app.test_client()
        headers = _login(client, 'admin', 'Admin123!', 'tenant-test')

        Employe(tenant_id=tenant.id, matricule='EMP001', nom='A', prenom='B').save()
        Employe(tenant_id=tenant.id, matricule='EMP002', nom='C', prenom='D').save()

        r = client.post('/api/v1/employes', headers=headers,
                        json={'matricule': 'EMP003', 'nom': 'E', 'prenom': 'F'})
        assert r.status_code == 201, r.get_json()

    def test_can_create_employee_under_limit(self, app):
        tenant, admin = _make_tenant_with_abonnement(max_employees=3)
        client = app.test_client()
        headers = _login(client, 'admin', 'Admin123!', 'tenant-test')

        r = client.post('/api/v1/employes', headers=headers,
                        json={'matricule': 'EMP001', 'nom': 'E', 'prenom': 'F'})
        assert r.status_code == 201, r.get_json()


class TestInternLimits:
    def test_can_create_interns_beyond_plan_limit(self, app):
        tenant, admin = _make_tenant_with_abonnement(max_interns=1)
        client = app.test_client()
        headers = _login(client, 'admin', 'Admin123!', 'tenant-test')

        Stagiaire(tenant_id=tenant.id, matricule='STG001', nom='A', prenom='B').save()

        r = client.post('/api/v1/stagiaires', headers=headers,
                        json={'matricule': 'STG002', 'nom': 'C', 'prenom': 'D'})
        assert r.status_code == 201, r.get_json()

    def test_can_create_intern_under_limit(self, app):
        tenant, admin = _make_tenant_with_abonnement(max_interns=2)
        client = app.test_client()
        headers = _login(client, 'admin', 'Admin123!', 'tenant-test')

        r = client.post('/api/v1/stagiaires', headers=headers,
                        json={'matricule': 'STG001', 'nom': 'C', 'prenom': 'D'})
        assert r.status_code == 201, r.get_json()


class TestModuleRestrictions:
    def test_employee_routes_available_without_module_in_plan(self, app):
        tenant, admin = _make_tenant_with_abonnement(modules='produits,clients')
        client = app.test_client()
        headers = _login(client, 'admin', 'Admin123!', 'tenant-test')

        r = client.get('/api/v1/employes', headers=headers)
        assert r.status_code == 200, r.get_json()

    def test_employee_routes_allowed_with_module(self, app):
        tenant, admin = _make_tenant_with_abonnement(modules='produits,clients,rh')
        client = app.test_client()
        headers = _login(client, 'admin', 'Admin123!', 'tenant-test')

        r = client.get('/api/v1/employes', headers=headers)
        assert r.status_code == 200, r.get_json()

    def test_super_admin_bypasses_module_restriction(self, app):
        tenant, admin = _make_tenant_with_abonnement(modules='produits')
        super_admin = Utilisateur(
            username='super',
            email='super@x.mg',
            password_hash=hash_password('Super123!'),
            role=Role.SUPER_ADMIN,
            statut=StatutUtilisateur.ACTIF,
        )
        db.session.add(super_admin)
        db.session.commit()
        client = app.test_client()
        headers = _login(client, 'super', 'Super123!')

        r = client.get('/api/v1/employes', headers=headers)
        assert r.status_code == 200, r.get_json()


class TestMultiTenantIsolation:
    def test_regular_tenant_user_can_access_business_modules(self, app):
        tenant, _ = _make_tenant_with_abonnement()
        user = Utilisateur(
            username='employee',
            email='employee@test.mg',
            password_hash=hash_password('Employee123!'),
            role=Role.USER,
            statut=StatutUtilisateur.ACTIF,
            tenant_id=tenant.id,
        )
        db.session.add(user)
        db.session.commit()

        client = app.test_client()
        headers = _login(client, 'employee', 'Employee123!', 'tenant-test')

        products_response = client.get('/api/v1/produits', headers=headers)
        assert products_response.status_code == 200, products_response.get_json()

        permissions_response = client.get('/api/v1/permissions', headers=headers)
        assert permissions_response.status_code == 403, permissions_response.get_json()

    def test_employee_created_by_tenant_a_not_visible_by_tenant_b(self, app):
        tenant_a = Tenant(nom='Tenant A', slug='tenant-a', statut=StatutTenant.ACTIF, plan='pro')
        tenant_b = Tenant(nom='Tenant B', slug='tenant-b', statut=StatutTenant.ACTIF, plan='pro')
        db.session.add_all([tenant_a, tenant_b])
        db.session.flush()
        for t in (tenant_a, tenant_b):
            db.session.add(Abonnement(
                tenant_id=t.id, montant=100.0, plan='pro',
                date_debut=datetime.utcnow(),
                date_fin=datetime.utcnow() + timedelta(days=30),
                statut=StatutAbonnement.ACTIF,
                max_admins=5, max_employees=100, max_interns=20,
                modules='rh,stocks,produits',
            ))
        admin_a = Utilisateur(
            username='admin_a', email='admin_a@a.mg',
            password_hash=hash_password('Admin123!'), role=Role.ADMIN,
            statut=StatutUtilisateur.ACTIF, tenant_id=tenant_a.id,
        )
        admin_b = Utilisateur(
            username='admin_b', email='admin_b@b.mg',
            password_hash=hash_password('Admin123!'), role=Role.ADMIN,
            statut=StatutUtilisateur.ACTIF, tenant_id=tenant_b.id,
        )
        db.session.add_all([admin_a, admin_b])
        db.session.commit()

        client_a = app.test_client()
        client_b = app.test_client()
        headers_a = _login(client_a, 'admin_a', 'Admin123!', 'tenant-a')
        headers_b = _login(client_b, 'admin_b', 'Admin123!', 'tenant-b')

        r = client_a.post('/api/v1/employes', headers=headers_a,
                        json={'matricule': 'EMP001', 'nom': 'A', 'prenom': 'B'})
        assert r.status_code == 201, r.get_json()

        r_a = client_a.get('/api/v1/employes', headers=headers_a)
        assert r_a.status_code == 200
        assert len(r_a.get_json()['employes']) == 1

        r_b = client_b.get('/api/v1/employes', headers=headers_b)
        assert r_b.status_code == 200
        assert len(r_b.get_json()['employes']) == 0

    def test_user_creation_scoped_to_current_tenant(self, app):
        tenant_a = Tenant(nom='Tenant A', slug='tenant-a', statut=StatutTenant.ACTIF, plan='pro')
        tenant_b = Tenant(nom='Tenant B', slug='tenant-b', statut=StatutTenant.ACTIF, plan='pro')
        db.session.add_all([tenant_a, tenant_b])
        db.session.flush()
        for t in (tenant_a, tenant_b):
            db.session.add(Abonnement(
                tenant_id=t.id, montant=100.0, plan='pro',
                date_debut=datetime.utcnow(),
                date_fin=datetime.utcnow() + timedelta(days=30),
                statut=StatutAbonnement.ACTIF,
                max_admins=5, max_employees=100, max_interns=20,
                modules='rh,stocks,produits',
            ))
        admin_a = Utilisateur(
            username='admin_a', email='admin_a@a.mg',
            password_hash=hash_password('Admin123!'), role=Role.ADMIN,
            statut=StatutUtilisateur.ACTIF, tenant_id=tenant_a.id,
        )
        db.session.add(admin_a)
        db.session.commit()

        client = app.test_client()
        headers_a = _login(client, 'admin_a', 'Admin123!', 'tenant-a')

        r = client.post('/api/v1/users', headers=headers_a,
                        json={'username': 'newuser', 'email': 'new@a.mg',
                              'password': 'Pass123!', 'role': 'user'})
        assert r.status_code == 201, r.get_json()
        assert r.get_json()['tenant_id'] == tenant_a.id


class TestEmployeeUserLimits:
    def test_can_create_more_employee_users_than_plan_limit(self, app):
        tenant, admin = _make_tenant_with_abonnement(max_employees=2)
        client = app.test_client()
        headers = _login(client, 'admin', 'Admin123!', 'tenant-test')

        r = client.post('/api/v1/users', headers=headers,
                        json={'username': 'emp1', 'email': 'emp1@test.mg',
                              'password': 'Pass123!', 'role': 'user'})
        assert r.status_code == 201, r.get_json()

        r = client.post('/api/v1/users', headers=headers,
                        json={'username': 'emp2', 'email': 'emp2@test.mg',
                              'password': 'Pass123!', 'role': 'user'})
        assert r.status_code == 201, r.get_json()

        r = client.post('/api/v1/users', headers=headers,
                        json={'username': 'emp3', 'email': 'emp3@test.mg',
                              'password': 'Pass123!', 'role': 'user'})
        assert r.status_code == 201, r.get_json()

    def test_admin_can_list_users_after_exceeding_plan_limit(self, app):
        tenant, admin = _make_tenant_with_abonnement(max_employees=2)
        client = app.test_client()
        headers = _login(client, 'admin', 'Admin123!', 'tenant-test')

        r = client.post('/api/v1/users', headers=headers,
                        json={'username': 'emp1', 'email': 'emp1@test.mg',
                              'password': 'Pass123!', 'role': 'user'})
        assert r.status_code == 201, r.get_json()

        r = client.post('/api/v1/users', headers=headers,
                        json={'username': 'emp2', 'email': 'emp2@test.mg',
                              'password': 'Pass123!', 'role': 'user'})
        assert r.status_code == 201, r.get_json()

        # Les limites de plan ne bloquent pas la création.
        r = client.post('/api/v1/users', headers=headers,
                        json={'username': 'emp3', 'email': 'emp3@test.mg',
                              'password': 'Pass123!', 'role': 'user'})
        assert r.status_code == 201, r.get_json()

        # Mais la liste des utilisateurs reste consultable
        r = client.get('/api/v1/users', headers=headers)
        assert r.status_code == 200, r.get_json()
        emails = [u['email'] for u in r.get_json()['users']]
        assert 'emp1@test.mg' in emails
        assert 'emp2@test.mg' in emails

    def test_can_create_employee_user_under_limit(self, app):
        tenant, admin = _make_tenant_with_abonnement(max_employees=3)
        client = app.test_client()
        headers = _login(client, 'admin', 'Admin123!', 'tenant-test')

        r = client.post('/api/v1/users', headers=headers,
                        json={'username': 'emp1', 'email': 'emp1@test.mg',
                              'password': 'Pass123!', 'role': 'user'})
        assert r.status_code == 201, r.get_json()

    def test_can_still_create_admin_when_employee_limit_reached(self, app):
        tenant, admin = _make_tenant_with_abonnement(max_employees=1, max_admins=2)
        client = app.test_client()
        headers = _login(client, 'admin', 'Admin123!', 'tenant-test')

        r = client.post('/api/v1/users', headers=headers,
                        json={'username': 'emp1', 'email': 'emp1@test.mg',
                              'password': 'Pass123!', 'role': 'user'})
        assert r.status_code == 201, r.get_json()

        r = client.post('/api/v1/users', headers=headers,
                        json={'username': 'admin2', 'email': 'admin2@test.mg',
                              'password': 'Pass123!', 'role': 'admin'})
        assert r.status_code == 201, r.get_json()

    def test_can_create_employee_users_beyond_plan_limit(self, app):
        tenant, admin = _make_tenant_with_abonnement(max_employees=1)
        client = app.test_client()
        headers = _login(client, 'admin', 'Admin123!', 'tenant-test')

        r = client.post('/api/v1/users', headers=headers,
                        json={'username': 'emp1', 'email': 'emp1@test.mg',
                              'password': 'Pass123!', 'role': 'user'})
        assert r.status_code == 201, r.get_json()

        r = client.post('/api/v1/users', headers=headers,
                        json={'username': 'emp2', 'email': 'emp2@test.mg',
                              'password': 'Pass123!', 'role': 'user'})
        assert r.status_code == 201, r.get_json()


    def test_super_admin_bypasses_employee_limit(self, app):
        tenant, admin = _make_tenant_with_abonnement(max_employees=1)
        super_admin = Utilisateur(
            username='super',
            email='super@x.mg',
            password_hash=hash_password('Super123!'),
            role=Role.SUPER_ADMIN,
            statut=StatutUtilisateur.ACTIF,
        )
        db.session.add(super_admin)
        db.session.commit()
        client = app.test_client()
        headers = _login(client, 'super', 'Super123!')

        r = client.post('/api/v1/users', headers=headers,
                        json={'username': 'emp1', 'email': 'emp1@test.mg',
                              'password': 'Pass123!', 'role': 'user',
                              'tenant_id': tenant.id})
        assert r.status_code == 201, r.get_json()


class TestNoSubscriptionRequired:
    def test_admin_can_login_and_use_modules_without_subscription(self, app):
        tenant = Tenant(
            nom='Tenant Sans Abonnement',
            slug='tenant-sans-abonnement',
            statut=StatutTenant.ACTIF,
            plan='gratuit',
        )
        db.session.add(tenant)
        db.session.flush()
        admin = Utilisateur(
            username='admin-sans-abo',
            email='admin-sans-abo@test.mg',
            password_hash=hash_password('Admin123!'),
            role=Role.ADMIN,
            statut=StatutUtilisateur.ACTIF,
            tenant_id=tenant.id,
        )
        db.session.add(admin)
        db.session.commit()

        client = app.test_client()
        headers = _login(
            client, 'admin-sans-abo', 'Admin123!', 'tenant-sans-abonnement'
        )
        response = client.get('/api/v1/employes', headers=headers)
        assert response.status_code == 200, response.get_json()


class TestFreeAccessLimits:

    def test_expired_subscription_has_unlimited_access(self, app):
        from app.security.plan_limits import _get_tenant_context
        from app.security.plans import AVAILABLE_MODULES

        tenant, admin = _make_tenant_with_abonnement(
            plan='pro', max_employees=3, modules='rh,stocks,produits'
        )
        abo = Abonnement.query.filter_by(tenant_id=tenant.id).first()
        abo.date_fin = datetime.utcnow() - timedelta(days=1)
        db.session.commit()

        _, limits, modules = _get_tenant_context(tenant)
        assert limits['max_employees'] == -1
        assert set(modules) == set(AVAILABLE_MODULES)

    def test_active_subscription_does_not_apply_stored_limits(self, app):
        from app.security.plan_limits import _get_tenant_context

        tenant, admin = _make_tenant_with_abonnement(
            plan='pro', max_employees=3
        )
        _, limits, _ = _get_tenant_context(tenant)
        assert limits['max_employees'] == -1
