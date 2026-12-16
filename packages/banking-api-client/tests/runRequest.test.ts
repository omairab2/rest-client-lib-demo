import { describe, expect, it } from "vitest";
import { runRequest } from "../src/HttpClient";
import { HttpError } from "../src/HttpError";
import type { ApiResponse, RequestState } from "../src/types";

describe("runRequest", () => {
  it("reporta loading:true y luego data/loading:false en éxito", async () => {
    const states: RequestState<string>[] = [];
    const successResponse: ApiResponse<string> = { data: "ok", status: 200, headers: {} };

    await runRequest(() => Promise.resolve(successResponse), (state) => states.push(state));

    expect(states[0]).toEqual({ data: null, loading: true, error: null });
    expect(states[1]).toEqual({ data: "ok", loading: false, error: null });
  });

  it("reporta loading:true y luego error/loading:false cuando la request falla", async () => {
    const states: RequestState<string>[] = [];
    const error = new HttpError("boom", 500);

    await runRequest<string>(() => Promise.reject(error), (state) => states.push(state));

    expect(states[0]).toEqual({ data: null, loading: true, error: null });
    expect(states[1]).toEqual({ data: null, loading: false, error });
  });
});
