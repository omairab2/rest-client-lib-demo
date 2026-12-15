import { Link, useParams } from "react-router-dom";
import { HttpError } from "http-core";
import { getAccountDetail } from "../api/accountsApi";
import { useApiRequest } from "../hooks/useApiRequest";
import { ErrorBanner } from "../components/ErrorBanner";

export function AccountDetail() {
  const { id } = useParams<{ id: string }>();
  const { data, loading, error } = useApiRequest(() => getAccountDetail(id!), [id]);

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <Link to="/" className="mb-6 inline-block text-sm text-brand-600 hover:underline">
        ← Volver a cuentas
      </Link>

      {loading && <div className="h-40 animate-pulse rounded-lg bg-slate-200" />}

      {!loading && error != null && (
        <ErrorBanner
          message={
            error instanceof HttpError && error.statusCode === 404
              ? "Esta cuenta no existe."
              : "No se pudo cargar el detalle de la cuenta."
          }
        />
      )}

      {!loading && !error && data && (
        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h1 className="text-2xl font-semibold text-slate-900">{data.name}</h1>
          <dl className="mt-4 space-y-2 text-sm text-slate-600">
            <div className="flex justify-between">
              <dt className="font-medium text-slate-500">Email</dt>
              <dd>{data.email}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="font-medium text-slate-500">Teléfono</dt>
              <dd>{data.phone}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="font-medium text-slate-500">Empresa</dt>
              <dd>{data.company.name}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="font-medium text-slate-500">Dirección</dt>
              <dd>
                {data.address.street}, {data.address.city}
              </dd>
            </div>
          </dl>
        </div>
      )}
    </div>
  );
}
