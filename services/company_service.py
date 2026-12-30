from repositories import company_repository as repo
from repositories import user_repository
from services.validators import AppError, parse_id, validar_email, validar_nombre, validar_rfc


def _validar_rfc_unico(tax_id, company_id=None):
    existente = repo.obtener_empresa_por_rfc(tax_id)
    if existente and existente["id"] != company_id:
        raise AppError(f"Ya existe una empresa con el RFC {tax_id}")


def obtener_empresa_o_error(company_id):
    empresa = repo.obtener_empresa(parse_id(company_id, "ID de empresa"))
    if empresa is None:
        raise AppError(f"La empresa con id {company_id} no existe")
    return empresa


def crear_empresa(data):
    name = validar_nombre(data.name)
    email = validar_email(data.email) if data.email else None
    tax_id = validar_rfc(data.tax_id) if data.tax_id else None
    if tax_id:
        _validar_rfc_unico(tax_id)
    return repo.crear_empresa(name, data.legal_name, tax_id, email, data.phone)


def _exigir_usuario_activo(actor):
    usuario = user_repository.obtener_usuario(actor["user_id"])
    if not usuario or not usuario["is_active"]:
        raise AppError("El usuario está inactivo")


def _exigir_admin_principal(actor, company_id):
    """Solo el administrador principal cambia los datos de su empresa. Se revisa antes de buscar la empresa
    para no revelar si existe una ajena."""
    if actor["company_id"] != parse_id(company_id, "ID de empresa"):
        raise AppError("El token no pertenece a esta empresa")
    _exigir_usuario_activo(actor)
    if not actor["is_admin"]:
        raise AppError("Solo el administrador principal puede modificar la empresa")


def listar_empresas(active_only, actor):
    """La empresa del token: las demás no se muestran."""
    _exigir_usuario_activo(actor)
    empresa = repo.obtener_empresa(actor["company_id"])
    if active_only and not empresa["is_active"]:
        return []
    return [empresa]


def consultar_empresa(company_id, actor):
    """Una empresa ajena responde igual que una inexistente: None."""
    _exigir_usuario_activo(actor)
    if actor["company_id"] != parse_id(company_id, "ID de empresa"):
        return None
    return repo.obtener_empresa(actor["company_id"])


def actualizar_empresa(data, actor):
    _exigir_admin_principal(actor, data.id)
    empresa = obtener_empresa_o_error(data.id)

    campos = {}
    if data.name is not None:
        campos["name"] = validar_nombre(data.name)
    if data.legal_name is not None:
        campos["legal_name"] = data.legal_name
    if data.tax_id is not None:
        campos["tax_id"] = validar_rfc(data.tax_id)
        _validar_rfc_unico(campos["tax_id"], empresa["id"])
    if data.email is not None:
        campos["email"] = validar_email(data.email)
    if data.phone is not None:
        campos["phone"] = data.phone
    if data.is_active is not None:
        campos["is_active"] = data.is_active

    if not campos:
        raise AppError("No se envió ningún campo para actualizar")
    return repo.actualizar_empresa(empresa["id"], campos)


def desactivar_empresa(company_id, actor):
    _exigir_admin_principal(actor, company_id)
    empresa = obtener_empresa_o_error(company_id)
    return repo.desactivar_empresa(empresa["id"])
