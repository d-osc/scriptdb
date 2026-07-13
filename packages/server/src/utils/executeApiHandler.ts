const MAX_RESULT_JSON = 256 * 1024;

// Note: do NOT use `export default await __handler(__input)` here — top-level await
// crashes Bun's vm.SourceTextModule silently (process exits with no error message).
// The consumer below awaits the namespace value if it's thenable instead.
export const buildRunnerForInline = (userCode: string, inputJson: string): string => {
  const transformed = userCode.replace(/export\s+default\s+/, "const __handler = ");
  return `${transformed}\nconst __input = ${inputJson}\nif (typeof __handler !== "function") {\n  throw new Error("Default export must be a function")\n}\nexport default __handler(__input)\n`;
};

export const truncate = (value: any): any => {
  try {
    const json = JSON.stringify(value);
    if (json.length <= MAX_RESULT_JSON) return value;
    return json.slice(0, MAX_RESULT_JSON) + "...[TRUNC]";
  } catch {
    return "[UNSERIALIZABLE_RESULT]";
  }
};

export type ApiHandlerResult = {
  ok: boolean;
  result?: any;
  error?: string;
  logs: any[];
  durationMs: number;
};

// Runs an inline API handler in the VM and resolves to the same envelope shape used by
// the WebSocket `run-api` command. Shared between WS dispatch and the HTTP server so
// both paths behave identically.
//
// `run` lets callers swap the VM invocation — the WS dispatcher passes a worker-pool
// runner when configured; the HTTP server uses the default in-process `vm.run`.
export async function executeApiHandler(params: {
  vm: any;
  code: string;
  input: unknown;
  run?: (runnerCode: string) => Promise<any>;
}): Promise<ApiHandlerResult> {
  const { vm, code, input } = params;

  let inputJson: string;
  try {
    inputJson = JSON.stringify(input ?? null);
  } catch {
    return { ok: false, error: "Input is not JSON-serializable", logs: [], durationMs: 0 };
  }

  const runnerCode = buildRunnerForInline(code || "", inputJson);
  const run = params.run ?? ((rc: string) => Promise.resolve(vm.run(rc, undefined)));

  const start = Date.now();
  try {
    const result = await run(runnerCode);
    let output = result?.namespace?.default;
    if (output && typeof (output as any).then === "function") {
      output = await output;
    }
    const logs = Array.isArray(result?.logs) ? result.logs : [];
    return { ok: true, result: truncate(output), logs, durationMs: Date.now() - start };
  } catch (err: any) {
    return {
      ok: false,
      error: (err && err.message) || String(err),
      logs: [],
      durationMs: Date.now() - start,
    };
  }
}
