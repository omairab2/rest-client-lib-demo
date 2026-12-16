import { createContext, useContext, useEffect, useEffectEvent, useId, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { runRequest, type ApiResponse, type RequestConfig, type RequestState } from "banking-api-client";
import { DEMO_FRAME_PREFIX, DEMO_READY, demoMethods as methods, demoScenarios as scenarios, isDemoMessage, type DemoMethod as Method, type DemoScenario as Scenario, type DemoSelection as Selection } from "mock-api/scenarios";
import "./scenarios.css";

const ScenarioContext = createContext<Selection & { managed: boolean }>({ scenario: "normal", method: "GET", managed: false });
const ScenarioControlsContext = createContext<Dispatch<SetStateAction<Selection>> | null>(null);

export function DemoScenarioProvider({ children }: { children: ReactNode }) {
  const [selection, setSelection] = useState<Selection>({ scenario: "normal", method: "GET" });
  const [managed, setManaged] = useState(false);
  useEffect(() => {
    if (window.parent === window || !window.name.startsWith(DEMO_FRAME_PREFIX)) return;
    const parentOrigin = window.name.slice(DEMO_FRAME_PREFIX.length);
    if (!URL.canParse(parentOrigin)) return;
    const parentUrl = new URL(parentOrigin);
    if (parentUrl.origin !== parentOrigin || (parentUrl.protocol !== "http:" && parentUrl.protocol !== "https:")) return;
    const receive = (event: MessageEvent<unknown>) => {
      if (event.source !== window.parent || event.origin !== parentOrigin || !isDemoMessage(event.data)) return;
      setSelection(event.data.selection);
      setManaged(true);
    };
    window.addEventListener("message", receive);
    window.parent.postMessage({ type: DEMO_READY }, parentOrigin);
    return () => window.removeEventListener("message", receive);
  }, []);
  return (
    <ScenarioContext.Provider value={{ ...selection, managed }}>
      <ScenarioControlsContext.Provider value={setSelection}>{children}</ScenarioControlsContext.Provider>
    </ScenarioContext.Provider>
  );
}

export function DemoScenarioPanel({ mutations = false }: { mutations?: boolean }) {
  const id = useId();
  const selection = useContext(ScenarioContext);
  const setSelection = useContext(ScenarioControlsContext);
  if (!setSelection) throw new Error("DemoScenarioPanel requiere DemoScenarioProvider.");
  if (selection.managed) return null;
  const current = scenarios.find((item) => item.value === selection.scenario);
  const groups = [...new Set(scenarios.map((item) => item.group))];
  return (
    <section className="demo-scenarios" aria-label="Escenarios de demo">
      <details>
        <summary>Escenarios de demo <span>{scenarios.find((item) => item.value === selection.scenario)?.label}</span></summary>
        <div className="demo-controls">
          <label htmlFor={`${id}-scenario`}>Escenario
            <select id={`${id}-scenario`} value={selection.scenario} onChange={(event) => {
              const scenario = scenarios.find((item) => item.value === event.target.value)!;
              setSelection((previous) => ({ scenario: scenario.value, method: "method" in scenario ? scenario.method : previous.method }));
            }}>
              {groups.map((group) => <optgroup key={group} label={group}>
                {scenarios.filter((item) => item.group === group).map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
              </optgroup>)}
            </select>
          </label>
          {mutations && <label htmlFor={`${id}-method`}>Aplicar a
            <select id={`${id}-method`} value={selection.method} disabled={current !== undefined && "method" in current} onChange={(event) => {
              const method = methods.find((item) => item.value === event.target.value)!.value;
              setSelection((previous) => ({ ...previous, method }));
            }}>
              {methods.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          </label>}
          <button type="button" onClick={() => setSelection({ scenario: "normal", method: "GET" })}>Restablecer escenario</button>
        </div>
        <p>{scenarios.find((item) => item.value === selection.scenario)?.description}</p>
        <p>Para recuperar el servicio, pulsa Restablecer escenario. Tus datos no se borran.</p>
      </details>
    </section>
  );
}

function scenarioConfig(scenario: Scenario): RequestConfig | undefined {
  return scenario === "normal" ? undefined : {
    headers: { "X-Demo-Scenario": scenario },
    ...(scenario === "timeout" ? { timeoutMs: 600 } : {}),
  };
}

export function useDemoRequestConfig() {
  const selection = useContext(ScenarioContext);
  return (method: Method) => scenarioConfig(selection.method === method ? selection.scenario : "normal");
}

interface QueryState<T> extends RequestState<T> {
  retry: () => void;
}

export function useApiRequest<T>(
  request: (config?: RequestConfig) => Promise<ApiResponse<T>>,
  deps: ReadonlyArray<unknown> = []
): QueryState<T> {
  const selection = useContext(ScenarioContext);
  const scenario = selection.method === "GET" ? selection.scenario : "normal";
  const [state, setState] = useState<RequestState<T>>({ data: null, loading: true, error: null });
  const [attempt, setAttempt] = useState(0);
  const execute = useEffectEvent((config: RequestConfig) => request(config));

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    void runRequest(() => execute({ ...scenarioConfig(scenario), signal: controller.signal }), (nextState) => {
      if (active && !controller.signal.aborted) setState(nextState);
    });
    return () => { active = false; controller.abort(); };
    // Los argumentos de dominio los declara el consumidor mediante deps.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scenario, attempt, ...deps]);

  return {
    ...state,
    retry: () => setAttempt((previous) => previous + 1),
  };
}

export function requestErrorMessage(error: unknown, fallback: string): string {
  // Los consumidores pueden usar otra copia de la librería y, por tanto, otro constructor.
  if (!(error instanceof Error) || error.name !== "HttpError" ||
      !("statusCode" in error) || typeof error.statusCode !== "number") return fallback;
  if (error.statusCode === 0) {
    const cause = "cause" in error ? error.cause : undefined;
    if (typeof cause === "object" && cause !== null && "name" in cause && (cause.name === "AbortError" || cause.name === "TimeoutError")) {
      return `${fallback} Se agotó el tiempo de espera.`;
    }
    return `${fallback} No se pudo conectar con el servicio. Comprueba tu conexión e inténtalo de nuevo.`;
  }
  return `${fallback.replace(/\.$/, "")} (código ${error.statusCode}).`;
}

export function RequestFeedback({ loading, error, retry, errorMessage }: {
  loading: boolean; error: unknown; retry: () => void; errorMessage: string;
}) {
  if (loading) return <div className="request-feedback" role="status">Cargando…</div>;
  if (error != null) return <ErrorBanner message={requestErrorMessage(error, errorMessage)} onRetry={retry} />;
  return null;
}

export function ErrorBanner({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return <div className="request-feedback request-error" role="alert">
    <p>{message}</p>{onRetry && <button type="button" onClick={onRetry}>Reintentar</button>}
  </div>;
}
