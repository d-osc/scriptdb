import type {
  CriticalSocketCommandSender,
  SocketCommandSender,
} from "./socketProtocol";
import { executeApiHandler } from "./executeApiHandler";

const API_NAME_PATTERN = /^[a-zA-Z0-9_-]+$/;

type ApisStorageLike = {
  getFile: (filePath: string) => Promise<{ success: boolean; content?: string; message?: string }>;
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
    if (!handler || handler.kind !== "inline") {
      sendWithBackpressure({
        id: object.id,
        command: "run-api",
        message: "ERROR",
        data: { ok: false, error: "Invalid handler in API definition", logs: [], durationMs: 0 },
      });
      return false;
    }

    const run = hasVmWorkers && typeof runVmWorker === "function"
      ? (runnerCode: string) => runVmWorker(runnerCode)
      : undefined;

    const result = await executeApiHandler({ vm, code: handler.code, input, run });
    try {
      sendWithBackpressure({
        id: object.id,
        command: "run-api",
        message: result.ok ? "OK" : "ERROR",
        data: result,
      });
    } catch (e) {
      console.error("run-api: failed to send response:", e);
    }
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
