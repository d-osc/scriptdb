import type {
  CriticalSocketCommandSender,
  SocketCommandSender,
} from "./socketProtocol";

const API_NAME_PATTERN = /^[a-zA-Z0-9_-]+$/;
const MAX_RESULT_JSON = 256 * 1024;

type ApisStorageLike = {
  getFile: (filePath: string) => Promise<{ success: boolean; content?: string; message?: string }>;
};

// Note: do NOT use `export default await __handler(__input)` here — top-level await
// crashes Bun's vm.SourceTextModule silently (process exits with no error message).
// The consumer below awaits the namespace value if it's thenable instead.
const buildRunnerForInline = (userCode: string, inputJson: string): string => {
  const transformed = userCode.replace(/export\s+default\s+/, "const __handler = ");
  return `${transformed}\nconst __input = ${inputJson}\nif (typeof __handler !== "function") {\n  throw new Error("Default export must be a function")\n}\nexport default __handler(__input)\n`;
};

const buildRunnerForScriptRef = (database: string, fn: string, inputJson: string): string => {
  return `import { ${fn} as __handler } from ${JSON.stringify(database)}\nconst __input = ${inputJson}\nif (typeof __handler !== "function") {\n  throw new Error("Imported ${fn} from ${database} is not a function")\n}\nexport default __handler(__input)\n`;
};

const truncate = (value: any): any => {
  try {
    const json = JSON.stringify(value);
    if (json.length <= MAX_RESULT_JSON) return value;
    return json.slice(0, MAX_RESULT_JSON) + "...[TRUNC]";
  } catch {
    return "[UNSERIALIZABLE_RESULT]";
  }
};

export async function handleRunApiCommand(params: {
  object: any;
  sendWithBackpressure: SocketCommandSender;
  sendCritical: CriticalSocketCommandSender;
  vm: any;
  hasVmWorkers: boolean;
  verifyScriptCommandAccess: (object: any) => void;
  runVmWorker: (payload: any) => Promise<any>;
  apisStorage: unknown;
}): Promise<boolean> {
  const {
    object,
    sendWithBackpressure,
    sendCritical,
    vm,
    hasVmWorkers,
    verifyScriptCommandAccess,
    runVmWorker,
    apisStorage,
  } = params;

  try {
    verifyScriptCommandAccess(object);

    if (!vm || typeof vm.run !== "function") {
      sendWithBackpressure({
        id: object.id,
        command: "run-api",
        message: "ERROR",
        data: { ok: false, error: "VM_NOT_AVAILABLE", logs: [], durationMs: 0 },
      });
      return false;
    }

    if (!apisStorage || typeof (apisStorage as ApisStorageLike).getFile !== "function") {
      sendWithBackpressure({
        id: object.id,
        command: "run-api",
        message: "ERROR",
        data: { ok: false, error: "Storage not available", logs: [], durationMs: 0 },
      });
      return false;
    }

    const data = (object.data && typeof object.data === "object") ? object.data : {};
    const name = typeof data.name === "string" ? data.name : "";
    if (!name || !API_NAME_PATTERN.test(name)) {
      sendWithBackpressure({
        id: object.id,
        command: "run-api",
        message: "ERROR",
        data: { ok: false, error: "Missing or invalid API name", logs: [], durationMs: 0 },
      });
      return false;
    }

    const input = data.input ?? null;
    let inputJson: string;
    try {
      inputJson = JSON.stringify(input);
    } catch {
      sendWithBackpressure({
        id: object.id,
        command: "run-api",
        message: "ERROR",
        data: { ok: false, error: "Input is not JSON-serializable", logs: [], durationMs: 0 },
      });
      return false;
    }

    const storage = apisStorage as ApisStorageLike;
    const fileResult = await storage.getFile(`${name}.json`);
    if (!fileResult.success || !fileResult.content) {
      sendWithBackpressure({
        id: object.id,
        command: "run-api",
        message: "ERROR",
        data: { ok: false, error: `API '${name}' not found`, logs: [], durationMs: 0 },
      });
      return false;
    }

    let definition: any;
    try {
      definition = JSON.parse(fileResult.content);
    } catch {
      sendWithBackpressure({
        id: object.id,
        command: "run-api",
        message: "ERROR",
        data: { ok: false, error: `API '${name}' definition is malformed`, logs: [], durationMs: 0 },
      });
      return false;
    }

    const handler = definition?.handler;
    if (!handler || (handler.kind !== "script-ref" && handler.kind !== "inline")) {
      sendWithBackpressure({
        id: object.id,
        command: "run-api",
        message: "ERROR",
        data: { ok: false, error: "Invalid handler in API definition", logs: [], durationMs: 0 },
      });
      return false;
    }

    const runnerCode = handler.kind === "script-ref"
      ? buildRunnerForScriptRef(handler.database, handler.function, inputJson)
      : buildRunnerForInline(handler.code || "", inputJson);

    const start = Date.now();
    const runPromise = hasVmWorkers
      ? runVmWorker(runnerCode)
      : Promise.resolve(vm.run(runnerCode, undefined));

    Promise.resolve(runPromise)
      .then(async (result: any) => {
        const durationMs = Date.now() - start;
        let output = result?.namespace?.default;
        if (output && typeof (output as any).then === "function") {
          output = await output;
        }
        const logs = Array.isArray(result?.logs) ? result.logs : [];
        try {
          sendWithBackpressure({
            id: object.id,
            command: "run-api",
            message: "OK",
            data: { ok: true, result: truncate(output), logs, durationMs },
          });
        } catch (e) {
          console.error("run-api: failed to send OK response:", e);
        }
      })
      .catch((err: any) => {
        const durationMs = Date.now() - start;
        try {
          sendWithBackpressure({
            id: object.id,
            command: "run-api",
            message: "ERROR",
            data: {
              ok: false,
              error: (err && err.message) || String(err),
              logs: [],
              durationMs,
            },
          });
        } catch (e) {
          console.error("run-api: failed to send ERROR response:", e);
        }
      });
  } catch (err) {
    try {
      await sendCritical({
        command: "run-api",
        message: "AUTH FAIL",
        data: ((err as Error) && (err as Error).message) || null,
      });
    } catch (e) {
      console.error("run-api: failed to send AUTH FAIL:", e);
    }
    return true;
  }

  return false;
}
