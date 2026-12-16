import { Link } from "react-router-dom";
import { useEffect, useId, useState, type FormEvent } from "react";
import { ErrorBanner, requestErrorMessage, useDemoRequestConfig } from "demo-ui";
import { deleteMovement, updateMovement, type Movement } from "../api/movementsApi";

interface MovementRowProps {
  movement: Movement;
  onUpdate: (movement: Movement) => void;
  onDeleteStart?: () => void;
  onDelete: (id: number) => void;
}

export function MovementRow({ movement, onUpdate, onDeleteStart, onDelete }: MovementRowProps) {
  const fieldId = useId();
  const requestConfig = useDemoRequestConfig();
  const [title, setTitle] = useState(movement.title);
  const [body, setBody] = useState(movement.body);
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!message) return;
    const timeout = window.setTimeout(() => setMessage(""), 2000);
    return () => window.clearTimeout(timeout);
  }, [message]);

  async function save(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    setMessage("");
    try {
      const response = await updateMovement({ ...movement, title: title.trim(), body: body.trim() }, requestConfig("PUT"));
      onUpdate(response.data);
      setEditing(false);
      setMessage("Cambios guardados.");
    } catch (error) {
      setError(requestErrorMessage(error, "No se pudo actualizar el movimiento."));
    } finally {
      setPending(false);
    }
  }

  async function remove() {
    onDeleteStart?.();
    setPending(true);
    setError(null);
    setMessage("");
    try {
      await deleteMovement(movement.id, requestConfig("DELETE"));
      onDelete(movement.id);
    } catch (error) {
      setError(requestErrorMessage(error, "No se pudo eliminar el movimiento."));
    } finally {
      setPending(false);
    }
  }

  const buttonClass = "bank-button border text-sm font-medium disabled:opacity-50";

  return (
    <div className="bank-movement-row space-y-3" aria-busy={pending}>
      {message && <p role="status" className="bank-success">{message}</p>}
      {error && <ErrorBanner message={error} />}
          {editing ? (
            <form onSubmit={save} className="space-y-4">
              <div>
                <label htmlFor={`${fieldId}-title`} className="block text-sm font-medium">Concepto</label>
                <input id={`${fieldId}-title`} required value={title} disabled={pending}
                  onChange={(event) => setTitle(event.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" />
              </div>
              <div>
                <label htmlFor={`${fieldId}-body`} className="block text-sm font-medium">Detalle</label>
                <textarea id={`${fieldId}-body`} required value={body} disabled={pending} rows={4}
                  onChange={(event) => setBody(event.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" />
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="submit" disabled={pending || !title.trim() || !body.trim()} className={`${buttonClass} bank-action-primary`}>
                  {pending ? "Guardando…" : "Guardar cambios"}
                </button>
                <button type="button" disabled={pending} className={buttonClass}
                  onClick={() => { setEditing(false); setError(null); }}>
                  Cancelar
                </button>
              </div>
            </form>
          ) : (
            <>
              <div className="bank-movement-summary">
                <span className="bank-movement-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M7 17 17 7M7 7h10v10" /></svg>
                </span>
                <div>
                  <h2 className="font-semibold text-slate-900">{movement.title}</h2>
                  <p className="mt-1 text-sm text-slate-600">{movement.body}</p>
                </div>
              </div>
              {confirming ? (
                <div className="space-y-3" role="group" aria-label="Confirmar eliminación">
                  <p className="text-sm text-slate-600">¿Eliminar este movimiento?</p>
                  <div className="bank-movement-actions flex flex-wrap gap-2">
                    <button type="button" disabled={pending} className={`${buttonClass} bank-danger`} onClick={remove}>
                      {pending ? "Eliminando…" : "Confirmar eliminación"}
                    </button>
                    <button type="button" disabled={pending} className={buttonClass}
                      onClick={() => { setConfirming(false); setError(null); }}>Cancelar</button>
                  </div>
                </div>
              ) : (
                <div className="bank-movement-actions flex flex-wrap gap-2">
                  <Link to={`/movements/${movement.id}`} className={`${buttonClass} text-brand-600`}>Ver detalle</Link>
                  <button type="button" className={buttonClass}
                    onClick={() => {
                      setTitle(movement.title); setBody(movement.body);
                      setEditing(true); setMessage("");
                    }}>Editar</button>
                  <button type="button" className={`${buttonClass} text-red-700`}
                    onClick={() => { setConfirming(true); setMessage(""); }}>Eliminar</button>
                </div>
              )}
        </>
      )}
    </div>
  );
}
