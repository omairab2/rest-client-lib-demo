import { Link, useParams } from "react-router-dom";
import { HttpError } from "banking-api-client";
import { RequestFeedback, useApiRequest } from "demo-ui";
import { getAccountDetail } from "../api/accountsApi";

export function AccountDetail() {
  const { id } = useParams<{ id: string }>();
  const request = useApiRequest((config) => getAccountDetail(id!, config), [id]);
  const { data, loading, error } = request;

  return (
    <div className="bank-page mx-auto max-w-2xl">
      <Link to="/" className="bank-back-link inline-block hover:underline">
        ← Volver a cuentas
      </Link>

      {loading && <div className="h-40 animate-pulse rounded-lg bg-slate-200" />}

      <RequestFeedback {...request}
          errorMessage={error instanceof HttpError && error.statusCode === 404
              ? "Esta cuenta no existe."
              : "No se pudo cargar el detalle de la cuenta."} />

      {!loading && !error && data && (
        <div className="bank-card p-6">
          <p className="bank-eyebrow">DETALLE DE CUENTA</p>
          <h1 className="text-2xl font-semibold text-slate-900">{data.name}</h1>
          <div className="bank-balance">
            <p>Saldo disponible</p>
            <p>{new Intl.NumberFormat("es-PE", { style: "currency", currency: data.currency }).format(data.balance)}</p>
          </div>
          <dl className="mt-4 space-y-2 text-sm text-slate-600">
            <div className="flex justify-between">
              <dt className="font-medium text-slate-500">Número</dt>
              <dd>{data.number}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="font-medium text-slate-500">Moneda</dt>
              <dd>{data.currency}</dd>
            </div>
          </dl>
        </div>
      )}
    </div>
  );
}
