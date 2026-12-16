import { Link, useParams } from "react-router-dom";
import { HttpError } from "banking-api-client";
import { RequestFeedback, useApiRequest } from "demo-ui";
import { getMovementDetail } from "../api/movementsApi";

export function MovementDetail() {
  const { id } = useParams<{ id: string }>();
  const request = useApiRequest((config) => getMovementDetail(id!, config), [id]);
  const { data, loading, error } = request;

  return (
    <div className="bank-page mx-auto max-w-2xl">
      <Link to="/" className="bank-back-link inline-block hover:underline">
        ← Volver a movimientos
      </Link>
      {loading && <div className="h-40 animate-pulse rounded-lg bg-slate-200" />}
      <RequestFeedback {...request} errorMessage={error instanceof HttpError && error.statusCode === 404
          ? "Este movimiento no existe." : "No se pudo cargar el detalle del movimiento."} />
      {!loading && !error && data && (
        <div className="bank-card space-y-3 p-6">
          <h1 className="text-xl font-semibold text-slate-900">{data.title}</h1>
          <p className="text-sm text-slate-600">{data.body}</p>
        </div>
      )}
    </div>
  );
}
