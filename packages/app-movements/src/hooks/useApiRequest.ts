import { useEffect, useRef, useState } from "react";
import { runRequest, type ApiResponse, type RequestState } from "http-core";

/**
 * Adaptador delgado de React sobre el helper agnóstico `runRequest` de http-core.
 * Igual que en app-accounts: la lógica de loading/error/data vive en la librería,
 * esto solo la conecta al ciclo de vida de un componente.
 */
export function useApiRequest<T>(
  request: () => Promise<ApiResponse<T>>,
  deps: ReadonlyArray<unknown> = []
): RequestState<T> {
  const [state, setState] = useState<RequestState<T>>({ data: null, loading: true, error: null });
  const requestRef = useRef(request);
  requestRef.current = request;

  useEffect(() => {
    let active = true;
    runRequest(requestRef.current, (nextState) => {
      if (active) setState(nextState);
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return state;
}
