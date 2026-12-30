from typing import List, Optional

import strawberry
from strawberry.tools import merge_types

from models.types import (
    AuthPayload,
    AuthUser,
    Company,
    CompanyUser,
    CreateCompanyAdminInput,
    CreateCompanyInput,
    CreateCompanyUserInput,
    Decimal,
    LoginInput,
    Me,
    UpdateCompanyInput,
    User,
)
from models.role_types import Role
from schema.finance_schema import FinanceMutation, FinanceQuery
from schema.role_schema import RoleMutation, RoleQuery
from services import company_service, user_service
from services.auth import leer_actor


# ==================================================
# QUERIES
# ==================================================

@strawberry.type
class Query:

    @strawberry.field
    def companies(self, info: strawberry.Info, active_only: Optional[bool] = None) -> List[Company]:
        return [Company(**row) for row in company_service.listar_empresas(active_only, leer_actor(info))]

    @strawberry.field
    def company(self, info: strawberry.Info, id: strawberry.ID) -> Optional[Company]:
        row = company_service.consultar_empresa(id, leer_actor(info))
        return Company(**row) if row else None

    @strawberry.field(description="Unidad III: membresía, empresa, rol y permisos del token de la sesión.")
    def me(self, info: strawberry.Info) -> Me:
        datos = user_service.sesion_actual(leer_actor(info))
        membresia = datos["membership"]
        return Me(
            company_user_id=membresia["id"],
            company_id=membresia["company_id"],
            is_admin=membresia["is_admin"],
            user=User(**datos["user"]),
            company=Company(**datos["company"]),
            role=Role(**datos["role"]) if datos["role"] else None,
            permissions=datos["permissions"],
        )

    @strawberry.field
    def company_users(
        self, info: strawberry.Info, company_id: strawberry.ID
    ) -> List[CompanyUser]:
        rows = user_service.listar_usuarios(company_id, leer_actor(info))
        return [CompanyUser(**row) for row in rows]


# ==================================================
# MUTATIONS
# ==================================================

@strawberry.type
class Mutation:

    # ---------- Día 1: empresas ----------

    @strawberry.mutation
    def create_company(self, input: CreateCompanyInput) -> Company:
        return Company(**company_service.crear_empresa(input))

    @strawberry.mutation
    def update_company(self, info: strawberry.Info, input: UpdateCompanyInput) -> Company:
        return Company(**company_service.actualizar_empresa(input, leer_actor(info)))

    @strawberry.mutation
    def deactivate_company(self, info: strawberry.Info, id: strawberry.ID) -> Company:
        return Company(**company_service.desactivar_empresa(id, leer_actor(info)))

    # ---------- Día 2: usuarios ----------

    @strawberry.mutation
    def login(self, input: LoginInput) -> AuthPayload:
        result = user_service.login(input)
        user = result["user"]
        return AuthPayload(
            token=result["token"],
            token_type=result["token_type"],
            user=AuthUser(id=user["id"], name=user["name"], email=user["email"]),
        )

    @strawberry.mutation
    def create_company_admin(self, input: CreateCompanyAdminInput) -> CompanyUser:
        return CompanyUser(**user_service.crear_admin(input))

    @strawberry.mutation
    def create_company_user(
        self, info: strawberry.Info, input: CreateCompanyUserInput
    ) -> CompanyUser:
        return CompanyUser(**user_service.crear_usuario(input, leer_actor(info)))

    @strawberry.mutation
    def deactivate_company_user(
        self, info: strawberry.Info, id: strawberry.ID
    ) -> CompanyUser:
        return CompanyUser(**user_service.desactivar_usuario(id, leer_actor(info)))


schema = strawberry.Schema(
    query=merge_types("Query", (Query, FinanceQuery, RoleQuery)),
    mutation=merge_types("Mutation", (Mutation, FinanceMutation, RoleMutation)),
    types=[Decimal],
)
