import { Link, useParams } from "react-router-dom";
import { HttpError } from "http-core";
import { getMovementDetail } from "../api/movementsApi";
import { useApiRequest } from "../hooks/useApiRequest";
import { ErrorBanner } from "../components/ErrorBanner";

export function MovementDetail() {
  const { id } = useParams<{ id: string }>();
  const { data, loading, error } = useApiRequest(() => getMovementDetail(id!), [id]);

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <Link to="/" className="mb-6 inline-block text-sm text-brand-600 hover:underline">
        ← Volver a movimientos
      </Link>

      {loading && <div className="h-40 animate-pulse rounded-lg bg-slate-200" />}

      {!loading && error != null && (
        <ErrorBanner
          message={
            error instanceof HttpError && error.statusCode === 404
              ? "Este movimiento no existe."
              : "No se pudo cargar el detalle del movimiento."
          }
        />
      )}

      {!loading && !error && data && (
        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h1 className="text-xl font-semibold capitalize text-slate-900">{data.title}</h1>
          <p className="mt-3 text-sm text-slate-600">{data.body}</p>
        </div>
      )}
    </div>
  );
}
