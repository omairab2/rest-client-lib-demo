import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { HttpError } from "banking-api-client";
import { ErrorBanner, RequestFeedback, requestErrorMessage, useApiRequest, useDemoRequestConfig } from "demo-ui";
import { getMovementTypes, registerMovement, type Movement } from "../api/movementsApi";

export function CreateMovement() {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [typeId, setTypeId] = useState("");
  const catalog = useApiRequest(getMovementTypes);
  const { data: types, loading: typesLoading, error: typesError } = catalog;
  const requestConfig = useDemoRequestConfig();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [created, setCreated] = useState<(Movement & { typeId: string }) | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const response = await registerMovement({ title: title.trim(), body: body.trim(), userId: 1, typeId }, requestConfig("POST"));
      setCreated(response.data);
    } catch (err) {
      setError(err);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="bank-page mx-auto max-w-2xl">
      <Link to="/" className="bank-back-link inline-block hover:underline">
        ← Volver a movimientos
      </Link>

      <div className="mb-6"><h1>Registrar movimiento</h1><p className="bank-description">Completa los datos de la operación.</p></div>

      {error != null && (
        <div className="mb-4">
          <ErrorBanner
            message={
              requestErrorMessage(error, "No se pudo registrar el movimiento.")
            }
          />
          {error instanceof HttpError && error.statusCode === 0 && <p className="mt-2 text-sm text-slate-600">
            Comprueba el listado antes de volver a enviar la operación.
          </p>}
        </div>
      )}

      {created ? (
        <div role="status" className="bank-card space-y-4 p-6">
          <p className="bank-success">Movimiento registrado</p>
          <p className="text-sm text-slate-600">
            El movimiento ya aparece en el listado.
          </p>
          <dl className="space-y-2 text-sm text-slate-700">
            <div><dt className="font-medium">Tipo</dt><dd>{types?.find((type) => type.id === created.typeId)?.name ?? created.typeId}</dd></div>
            <div><dt className="font-medium">Concepto</dt><dd>{created.title}</dd></div>
            <div><dt className="font-medium">Detalle</dt><dd>{created.body}</dd></div>
          </dl>
          <Link to={`/movements/${created.id}`} className="block text-sm text-brand-600 hover:underline">
            Ver detalle del movimiento
          </Link>
          <button
            type="button"
            onClick={() => {
              setCreated(null);
              setTitle("");
              setBody("");
              setTypeId("");
            }}
            className="bank-primary"
          >
            Registrar otro movimiento
          </button>
        </div>
      ) : (
      <form onSubmit={handleSubmit} aria-busy={submitting} className="bank-card space-y-4 p-6">
        <fieldset disabled={submitting} className="space-y-4">
        <div>
          <label htmlFor="type" className="block text-sm font-medium text-slate-700">Tipo de movimiento</label>
          <select
            id="type"
            required
            disabled={typesLoading || typesError != null || !types?.length}
            value={typeId}
            onChange={(e) => setTypeId(e.target.value)}
            className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
          >
            <option value="">{typesLoading ? "Cargando tipos..." : "Selecciona un tipo"}</option>
            {types?.map((type) => <option key={type.id} value={type.id}>{type.name}</option>)}
          </select>
          <div className="mt-2"><RequestFeedback {...catalog} errorMessage="No se pudieron cargar los tipos de movimiento." /></div>
          {!typesLoading && typesError == null && types?.length === 0 && (
            <p className="mt-2 text-sm text-red-700" role="alert">No hay tipos de movimiento disponibles.</p>
          )}
        </div>
        <div>
          <label htmlFor="title" className="block text-sm font-medium text-slate-700">
            Concepto
          </label>
          <input
            id="title"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
            placeholder="Ej: Depósito en efectivo"
          />
        </div>
        <div>
          <label htmlFor="body" className="block text-sm font-medium text-slate-700">
            Detalle
          </label>
          <textarea
            id="body"
            required
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={4}
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
            placeholder="Descripción del movimiento"
          />
        </div>
        <button
          type="submit"
          disabled={submitting || typesLoading || typesError != null || !types?.length || !title.trim() || !body.trim() || !typeId}
          className="bank-primary disabled:opacity-60"
        >
          {submitting ? "Registrando…" : "Registrar movimiento"}
        </button>
        </fieldset>
      </form>
      )}
    </div>
  );
}
