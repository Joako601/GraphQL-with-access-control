"""Control de acceso a la empresa: leer, editar y desactivar (sin base de datos).

    python -m unittest pruebas.test_acceso_empresas -v
"""
import os
import unittest
from types import SimpleNamespace
from unittest.mock import patch

os.environ.setdefault("JWT_SECRET", "solo-para-pruebas")  # services.auth lo exige al importarse

from schema.schema import schema  # noqa: E402
from services import company_service as svc  # noqa: E402
from services.validators import AppError  # noqa: E402

ADMIN = {"id": 1, "company_id": 1, "user_id": 1, "is_admin": True}
CONTADOR = {"id": 2, "company_id": 1, "user_id": 2, "is_admin": False}
EMPRESA = {"id": 1, "name": "Propia", "is_active": True}


def cambio(company_id="1"):
    return SimpleNamespace(id=company_id, name="Nuevo nombre", legal_name=None, tax_id=None, email=None,
                           phone=None, is_active=None)


class SinTokenTest(unittest.TestCase):

    def test_las_operaciones_piden_token(self):
        contexto = {"request": SimpleNamespace(headers={})}
        for operacion in (
            "{ companies { id } }",
            '{ company(id: "1") { id } }',
            '{ role(id: "1") { id } }',
            'mutation { updateCompany(input: { id: "1", name: "X" }) { id } }',
            'mutation { deactivateCompany(id: "1") { id } }',
        ):
            with self.subTest(operacion):
                resultado = schema.execute_sync(operacion, context_value=contexto)
                self.assertIn("Falta el token", resultado.errors[0].message)


@patch.object(svc.user_repository, "obtener_usuario", return_value={"is_active": True})
@patch.object(svc.repo, "obtener_empresa", return_value=EMPRESA)
class EmpresaDelTokenTest(unittest.TestCase):

    def test_solo_se_lee_la_empresa_propia(self, *_):
        self.assertEqual(svc.listar_empresas(None, CONTADOR), [EMPRESA])
        self.assertEqual(svc.consultar_empresa("1", CONTADOR), EMPRESA)
        self.assertIsNone(svc.consultar_empresa("2", CONTADOR))

    @patch.object(svc.repo, "desactivar_empresa")
    @patch.object(svc.repo, "actualizar_empresa")
    def test_el_administrador_principal_modifica_su_empresa(self, actualizar, desactivar, *_):
        svc.actualizar_empresa(cambio(), ADMIN)
        actualizar.assert_called_once_with(1, {"name": "Nuevo nombre"})
        svc.desactivar_empresa("1", ADMIN)
        desactivar.assert_called_once_with(1)

    @patch.object(svc.repo, "desactivar_empresa")
    @patch.object(svc.repo, "actualizar_empresa")
    def test_nadie_mas_la_modifica(self, actualizar, desactivar, *_):
        for actor, empresa, mensaje in (
            (CONTADOR, "1", "Solo el administrador principal"),
            (ADMIN, "2", "El token no pertenece a esta empresa"),
        ):
            with self.subTest(mensaje):
                with self.assertRaisesRegex(AppError, mensaje):
                    svc.actualizar_empresa(cambio(empresa), actor)
                with self.assertRaisesRegex(AppError, mensaje):
                    svc.desactivar_empresa(empresa, actor)
        actualizar.assert_not_called()
        desactivar.assert_not_called()

    def test_un_usuario_inactivo_no_entra(self, _empresa, usuario):
        usuario.return_value = {"is_active": False}
        for accion in (
            lambda: svc.listar_empresas(None, ADMIN),
            lambda: svc.consultar_empresa("1", ADMIN),
            lambda: svc.actualizar_empresa(cambio(), ADMIN),
            lambda: svc.desactivar_empresa("1", ADMIN),
        ):
            with self.assertRaisesRegex(AppError, "inactivo"):
                accion()


if __name__ == "__main__":
    unittest.main()
