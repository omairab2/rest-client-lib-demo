import { useState, type FormEvent } from "react";
import { useNavigate, Link } from "react-router-dom";
import { HttpError } from "http-core";
import { registerMovement } from "../api/movementsApi";
import { ErrorBanner } from "../components/ErrorBanner";

export function CreateMovement() {
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<unknown>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const response = await registerMovement({ title, body, userId: 1 });
      navigate(`/movements/${response.data.id}`);
    } catch (err) {
      setError(err);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <Link to="/" className="mb-6 inline-block text-sm text-brand-600 hover:underline">
        ← Volver a movimientos
      </Link>

      <h1 className="mb-6 text-2xl font-semibold text-slate-900">Registrar movimiento</h1>

      {error != null && (
        <div className="mb-4">
          <ErrorBanner
            message={
              error instanceof HttpError
                ? `No se pudo registrar el movimiento (código ${error.statusCode}).`
                : "Ocurrió un error inesperado al registrar el movimiento."
            }
          />
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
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
          disabled={submitting}
          className="rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-60"
        >
          {submitting ? "Registrando…" : "Registrar movimiento"}
        </button>
      </form>
    </div>
  );
}
