export type DemoMethod = "GET" | "POST";

export const demoScenarios = [
  { value: "normal", label: "Normal · 200", group: "Respuestas correctas", description: "Respuestas habituales. Los cambios se conservan al navegar." },
  { value: "slow", label: "Respuesta lenta · 200", group: "Respuestas correctas", description: "Demora de 2,5 segundos y responde HTTP 200." },
  { value: "empty", label: "Lista vacía · 200", group: "Respuestas correctas", method: "GET", description: "Responde HTTP 200 sin resultados y sin borrar los datos." },
  { value: "not-found", label: "No encontrado · 404", group: "Errores HTTP", method: "GET", description: "Abre cualquier detalle para recibir HTTP 404 sin borrar el registro." },
  { value: "unavailable", label: "Servicio no disponible · 503", group: "Errores HTTP", status: 503, description: "Devuelve HTTP 503 sin modificar datos." },
  { value: "timeout", label: "Tiempo de espera del cliente", group: "Sin respuesta HTTP", description: "La petición vence a los 600 ms. No hay código HTTP: el cliente no llega a recibir respuesta." },
] as const;

export type DemoScenario = typeof demoScenarios[number]["value"];
export interface DemoSelection { scenario: DemoScenario; method: DemoMethod }
export const demoMethods: { value: DemoMethod; label: string }[] = [
  { value: "GET", label: "Consultas" }, { value: "POST", label: "Registrar" },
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
