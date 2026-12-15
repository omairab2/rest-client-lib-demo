import { Link } from "react-router-dom";
import { HttpError } from "http-core";
import { getAccounts } from "../api/accountsApi";
import { useApiRequest } from "../hooks/useApiRequest";
import { ErrorBanner } from "../components/ErrorBanner";
import { SkeletonList } from "../components/SkeletonList";

export function AccountsList() {
  const { data, loading, error } = useApiRequest(getAccounts, []);

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="mb-6 text-2xl font-semibold text-slate-900">Cuentas</h1>

      {loading && <SkeletonList rows={5} />}

      {!loading && error != null && (
        <ErrorBanner
          message={
            error instanceof HttpError
              ? `No se pudieron cargar las cuentas (código ${error.statusCode}).`
              : "Ocurrió un error inesperado al cargar las cuentas."
          }
        />
      )}

      {!loading && !error && (
        <ul className="divide-y divide-slate-200 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
          {data?.map((account) => (
            <li key={account.id}>
              <Link
                to={`/accounts/${account.id}`}
                className="flex items-center justify-between px-4 py-3 hover:bg-brand-50"
              >
                <div>
                  <p className="font-medium text-slate-900">{account.name}</p>
                  <p className="text-sm text-slate-500">{account.email}</p>
                </div>
                <span className="text-brand-600">Ver detalle →</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
