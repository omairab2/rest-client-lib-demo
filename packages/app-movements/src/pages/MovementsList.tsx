import { Link } from "react-router-dom";
import { HttpError } from "http-core";
import { getMovements } from "../api/movementsApi";
import { useApiRequest } from "../hooks/useApiRequest";
import { ErrorBanner } from "../components/ErrorBanner";
import { SkeletonList } from "../components/SkeletonList";

export function MovementsList() {
  const { data, loading, error } = useApiRequest(getMovements, []);

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-slate-900">Movimientos</h1>
        <Link
          to="/new"
          className="rounded-md bg-brand-600 px-3 py-2 text-sm font-medium text-white hover:bg-brand-700"
        >
          + Registrar movimiento
        </Link>
      </div>

      {loading && <SkeletonList rows={5} />}

      {!loading && error != null && (
        <ErrorBanner
          message={
            error instanceof HttpError
              ? `No se pudieron cargar los movimientos (código ${error.statusCode}).`
              : "Ocurrió un error inesperado al cargar los movimientos."
          }
        />
      )}

      {!loading && !error && (
        <ul className="divide-y divide-slate-200 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
          {data?.slice(0, 20).map((movement) => (
            <li key={movement.id}>
              <Link
                to={`/movements/${movement.id}`}
                className="flex items-center justify-between px-4 py-3 hover:bg-brand-50"
              >
                <p className="truncate pr-4 font-medium capitalize text-slate-900">
                  {movement.title}
                </p>
                <span className="shrink-0 text-brand-600">Ver detalle →</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
