import { useEffect, useRef, useState } from "react";
import { runRequest, type ApiResponse, type RequestState } from "http-core";

/**
 * Adaptador delgado de React sobre el helper agnóstico `runRequest` de http-core.
 * La lógica de loading/error/data vive en la librería; acá solo la conectamos
 * al ciclo de vida de un componente de React.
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
