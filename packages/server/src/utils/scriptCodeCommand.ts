import type {
  CriticalSocketCommandSender,
  SocketCommandSender,
} from "./socketProtocol";

export async function handleScriptCodeCommand(params: {
  object: any;
  sendWithBackpressure: SocketCommandSender;
  sendCritical: CriticalSocketCommandSender;
  vm: any;
  hasVmWorkers: boolean;
  verifyScriptCommandAccess: (object: any) => void;
  validateScriptPayload: (payload: any) => Promise<any>;
  runVmWorker: (payload: any) => Promise<any>;
  sanitizeScriptResult: (result: any, databaseName?: string) => Promise<any>;
}): Promise<boolean> {
  const {
    object,
    sendWithBackpressure,
    sendCritical,
    vm,
    hasVmWorkers,
    verifyScriptCommandAccess,
    validateScriptPayload,
    runVmWorker,
    sanitizeScriptResult,
  } = params;

  console.log("script-code command", object);

  try {
    verifyScriptCommandAccess(object);

    console.log("script-code: token verified, checking VM...");

    if (!vm || typeof vm.run !== "function") {
      console.error("script-code: VM not available");
      sendWithBackpressure({
        command: "script-code",
        message: "ERROR",
        data: "VM_NOT_AVAILABLE",
      });
      return false;
    }

    console.log("script-code: VM available, preparing data...");

    const data =
      object.data && typeof object.data === "object"
        ? object.data
        : {};

    const allowed = await validateScriptPayload(data);

    console.log("script-code: validation complete, allowed keys:", Object.keys(allowed));

    if (Object.keys(allowed).length === 0) {
      console.error("script-code: empty payload after validation");
      try {
        sendWithBackpressure({
          id: object.id,
          command: "script-code",
          message: "ERROR",
          data: "INVALID_PAYLOAD",
        });
      } catch (e) {}
      return false;
    }

    const code = allowed.code;
    const databaseName = allowed.databaseName;

    if (!code || typeof code !== "string") {
      console.error("script-code: invalid code type");
      try {
        sendWithBackpressure({
          id: object.id,
          command: "script-code",
          message: "ERROR",
          data: "Missing or invalid code",
        });
      } catch (e) {}
      return false;
    }

    console.log("script-code: running code for database:", databaseName);

    const runPromise = hasVmWorkers
      ? runVmWorker(code)
      : Promise.resolve(vm.run(code, databaseName));

    console.log("script-code: calling VM...");

    Promise.resolve(runPromise)
      .then(async (result) => {
        console.log("script-code: VM returned result:", typeof result);
        let output: any;
        try {
          output = await sanitizeScriptResult(result, databaseName);
        } catch (e) {
          console.error("script-code: error during sanitize:", e);
          sendWithBackpressure({
            id: object.id,
            command: "script-code",
            message: "ERROR",
            data: ((e as Error) && (e as Error).message) || String(e),
          });
          return;
        }
        console.log("script-code: sanitized result:", typeof output);
        // sendWithBackpressure() swallows JSON.stringify failures internally, so a
        // non-serializable result (circular ref, BigInt, Proxy, live module
        // namespace, ...) would silently drop the OK response and leave the client
        // hanging forever — even though "sending OK response" was logged. The
        // "get-db works but script-code gets no reply" symptom is exactly this.
        // Validate serialization first and fall back to ERROR so the client ALWAYS
        // gets a reply for this id.
        try {
          JSON.stringify(output);
        } catch (e) {
          console.error(
            "script-code: result is not JSON-serializable, sending ERROR fallback:",
            e
          );
          sendWithBackpressure({
            id: object.id,
            command: "script-code",
            message: "ERROR",
            data: "result_not_serializable",
          });
          return;
        }
        console.log("script-code: sending OK response with id:", object.id);
        sendWithBackpressure({
          id: object.id,
          command: "script-code",
          message: "OK",
          data: output,
        });
      })
      .catch((err) => {
        console.error("script-code: VM error:", err);
        try {
          sendWithBackpressure({
            id: object.id,
            command: "script-code",
            message: "ERROR",
            data: ((err as Error) && (err as Error).message) || String(err),
          });
        } catch (e) {
          console.error("script-code: failed to send ERROR response:", e);
        }
      });
  } catch (err) {
    try {
      // Include the request id so the client can match this response to its
      // pending request and reject it. Without the id, the reply can't be routed
      // and the request hangs forever (the browser stays on "Executing...").
      await sendCritical({
        id: object.id,
        command: "script-code",
        message: "AUTH FAIL",
        data: ((err as Error) && (err as Error).message) || null,
      });
      console.log("Token verification AUTH FAIL sent and flushed - client will close");
    } catch (e) {
      console.error("Error sending token AUTH FAIL:", e);
    }
    return true;
  }

  return false;
}