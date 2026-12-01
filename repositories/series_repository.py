from database.database import get_connection

# ==================================================
# SERIES DIARIAS (Unidad III, Actividad 4; solo lectura)
# ==================================================


def obtener_totales_diarios(company_id, inicio, fin, account_id=None):
    """Ingresos y egresos por día UTC de transactionDate dentro de [inicio, fin).

    Solo devuelve los días que tienen movimientos; el servicio completa los días vacíos con 0.00.
    Se agrupa en PostgreSQL (no se descargan movimientos sueltos) con los mismos filtros que
    obtener_balances: empresa del token, movimientos activos y la cuenta, si se pide una.
    """
    with get_connection() as connection:
        sql = """
            SELECT
                (t.transaction_date AT TIME ZONE 'UTC')::date AS dia,
                COALESCE(SUM(t.amount) FILTER (WHERE t.transaction_type = 'INCOME'), 0) AS total_income,
                COALESCE(SUM(t.amount) FILTER (WHERE t.transaction_type = 'EXPENSE'), 0) AS total_expense
            FROM transactions t
            JOIN accounts a ON a.id = t.account_id AND a.company_id = t.company_id
            WHERE a.company_id = %(company_id)s
              AND t.is_active
              AND t.transaction_date >= %(inicio)s
              AND t.transaction_date < %(fin)s
              AND (%(account_id)s::int IS NULL OR a.id = %(account_id)s::int)
            GROUP BY dia
            ORDER BY dia;
        """
        params = {"company_id": company_id, "inicio": inicio, "fin": fin, "account_id": account_id}
        return connection.execute(sql, params).fetchall()
