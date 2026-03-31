import type { SocketCommandSender } from "./socketProtocol";

export function getErrorMessage(error: unknown) {
  return ((error as Error) && (error as Error).message) || String(error);
}

export function sendCommandEnvelope(params: {
  sendWithBackpressure: SocketCommandSender;
  objectId: any;
  command: string;
  message: string;
  data: any;
}) {
  params.sendWithBackpressure({
    id: params.objectId,
    action: params.command,
    command: params.command,
    message: params.message,
    data: params.data,
  });
}

export async function executeCommandWithResponse<T>(params: {
  object: any;
  command: string;
  sendWithBackpressure: SocketCommandSender;
  execute: () => Promise<T>;
  onSuccess?: (data: T) => void;
  errorLogPrefix?: string;
}) {
  try {
    const data = await params.execute();
    params.onSuccess?.(data);
    sendCommandEnvelope({
      sendWithBackpressure: params.sendWithBackpressure,
      objectId: params.object.id,
      command: params.command,
      message: "SUCCESS",
      data,
    });
  } catch (error) {
    if (params.errorLogPrefix) {
      console.error(params.errorLogPrefix, error);
    }
    try {
      sendCommandEnvelope({
        sendWithBackpressure: params.sendWithBackpressure,
        objectId: params.object.id,
        command: params.command,
        message: "ERROR",
        data: getErrorMessage(error),
      });
    } catch (sendError) {
      if (params.errorLogPrefix) {
        console.error("Failed to send error response:", sendError);
      }
    }
  }
}