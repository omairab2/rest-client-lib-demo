import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { RequestFeedback, ResultList, SkeletonList, useApiRequest } from "demo-ui";
import { getMovements, type Movement } from "../api/movementsApi";
import { MovementRow } from "../components/MovementRow";

export function MovementsList() {
  const request = useApiRequest(getMovements, []);
  const { data, loading, error } = request;
  const [updates, setUpdates] = useState<Record<number, Movement>>({});
  const [removed, setRemoved] = useState<number[]>([]);
  const [message, setMessage] = useState("");
  useEffect(() => {
    if (loading) setMessage("");
  }, [loading]);
  useEffect(() => {
    if (!message) return;
    const timeout = window.setTimeout(() => setMessage(""), 2000);
    return () => window.clearTimeout(timeout);
  }, [message]);

  return (
    <div className="bank-page mx-auto max-w-2xl">
      <div className="bank-page-heading">
        <div><h1>Movimientos</h1><p className="bank-description">Consulta y gestiona tus operaciones.</p></div>
        <Link
          to="/new"
          className="bank-primary"
        >
          + Registrar movimiento
        </Link>
      </div>
      <p className="mb-4 text-sm text-slate-500">
        Datos de ejemplo. Los cambios se reinician al recargar.
      </p>
      {message && <p role="status" className="bank-success mb-4">{message}</p>}

      {loading && <SkeletonList rows={3} />}

      <RequestFeedback {...request} errorMessage="No se pudieron cargar los movimientos." />

      {!loading && !error && data && (
        <ResultList
          items={data.filter((movement) => !removed.includes(movement.id)).map((movement) => updates[movement.id] ?? movement)}
          renderItem={(movement) => (
            <li key={movement.id}>
              <MovementRow movement={movement}
                onUpdate={(updated) => setUpdates((previous) => ({ ...previous, [updated.id]: updated }))}
                onDeleteStart={() => setMessage("")}
                onDelete={(id) => {
                  setRemoved((previous) => [...previous, id]);
                  setMessage("Movimiento eliminado.");
                }}
              />
            </li>
          )}
        />
      )}
    </div>
  );
}
