export type DemoMethod = "GET" | "POST" | "PUT" | "DELETE";

export const demoScenarios = [
  { value: "normal", label: "Normal · 200", group: "Respuestas correctas", description: "Respuestas habituales. Los cambios se conservan al navegar." },
  { value: "slow", label: "Respuesta lenta · 200", group: "Respuestas correctas", description: "Demora de 2,5 segundos y responde HTTP 200." },
  { value: "empty", label: "Lista vacía · 200", group: "Respuestas correctas", method: "GET", description: "Responde HTTP 200 sin resultados y sin borrar los datos." },
  { value: "bad-request", label: "Solicitud incorrecta · 400", group: "Errores del cliente", status: 400, description: "Devuelve HTTP 400 sin modificar datos." },
  { value: "unauthorized", label: "No autorizado · 401", group: "Errores del cliente", status: 401, description: "Devuelve HTTP 401 sin modificar datos." },
  { value: "forbidden", label: "Prohibido · 403", group: "Errores del cliente", status: 403, description: "Devuelve HTTP 403 sin modificar datos." },
  { value: "not-found", label: "No encontrado · 404", group: "Errores del cliente", method: "GET", description: "Abre cualquier detalle para recibir HTTP 404 sin borrar el registro." },
  { value: "method-not-allowed", label: "Método no permitido · 405", group: "Errores del cliente", status: 405, description: "Devuelve HTTP 405 sin modificar datos." },
  { value: "http-timeout", label: "Tiempo de espera HTTP · 408", group: "Errores del cliente", status: 408, description: "El servicio responde HTTP 408." },
  { value: "conflict", label: "Conflicto · 409", group: "Errores del cliente", status: 409, description: "Devuelve HTTP 409 sin modificar datos." },
  { value: "unsupported-media", label: "Contenido no admitido · 415", group: "Errores del cliente", status: 415, description: "Devuelve HTTP 415 sin modificar datos." },
  { value: "unprocessable", label: "Entidad no procesable · 422", group: "Errores del cliente", status: 422, description: "Devuelve HTTP 422 sin modificar datos." },
  { value: "too-many", label: "Demasiadas solicitudes · 429", group: "Errores del cliente", status: 429, description: "Devuelve HTTP 429 sin modificar datos." },
  { value: "error", label: "Error del servidor · 500", group: "Errores del servidor", status: 500, description: "Devuelve HTTP 500 sin modificar datos." },
  { value: "bad-gateway", label: "Puerta de enlace · 502", group: "Errores del servidor", status: 502, description: "Devuelve HTTP 502 sin modificar datos." },
  { value: "unavailable", label: "Servicio no disponible · 503", group: "Errores del servidor", status: 503, description: "Devuelve HTTP 503 sin modificar datos." },
  { value: "gateway-timeout", label: "Espera de la puerta de enlace · 504", group: "Errores del servidor", status: 504, description: "Devuelve HTTP 504 sin modificar datos." },
  { value: "timeout", label: "Tiempo de espera del cliente", group: "Sin respuesta HTTP", description: "La petición vence a los 600 ms. No hay código HTTP: el cliente no llega a recibir respuesta." },
] as const;

export type DemoScenario = typeof demoScenarios[number]["value"];
export interface DemoSelection { scenario: DemoScenario; method: DemoMethod }
export const demoMethods: { value: DemoMethod; label: string }[] = [
  { value: "GET", label: "Consultas" }, { value: "POST", label: "Registrar" },
  { value: "PUT", label: "Editar" }, { value: "DELETE", label: "Eliminar" },
];

export const DEMO_READY = "rest-client-demo:ready";
export const DEMO_SELECTION = "rest-client-demo:scenario";
export const DEMO_FRAME_PREFIX = "rest-client-demo:";

export function demoScenario(value: string) {
  return demoScenarios.find((item) => item.value === value);
}

export function isDemoSelection(value: unknown): value is DemoSelection {
  if (typeof value !== "object" || value === null || !("scenario" in value) || !("method" in value)) return false;
  const scenario = demoScenario(String(value.scenario));
  return scenario !== undefined
    && demoMethods.some((item) => item.value === value.method)
    && (!("method" in scenario) || value.method === scenario.method);
}

export function isDemoMessage(value: unknown): value is { type: typeof DEMO_SELECTION; selection: DemoSelection } {
  return typeof value === "object" && value !== null
    && "type" in value && value.type === DEMO_SELECTION
    && "selection" in value && isDemoSelection(value.selection);
}
