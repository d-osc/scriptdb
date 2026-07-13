import {
  createMiddlewareCommand,
  getMiddlewareCommand,
  listMiddlewareCommand,
  removeMiddlewareCommand,
  saveMiddlewareCommand,
} from "./middlewareInfoCommands";
import { executeCommandWithResponse } from "./commandResponse";
import type { SocketCommandSender } from "./socketProtocol";

export async function dispatchMiddlewareInfoCommand(params: {
  object: any;
  commandOrAction: string;
  sendWithBackpressure: SocketCommandSender;
  secret: string;
  middlewareStorage: any;
}) {
  const {
    object,
    commandOrAction,
    sendWithBackpressure,
    secret,
    middlewareStorage,
  } = params;

  switch (commandOrAction) {
    case "create-middleware":
      console.log("create-middleware command", object);
      await executeCommandWithResponse({
        object,
        command: commandOrAction,
        sendWithBackpressure,
        execute: () =>
          createMiddlewareCommand({
            object,
            secret,
            storage: middlewareStorage,
          }),
        errorLogPrefix: "create-middleware ERROR:",
      });
      return true;

    case "list-middleware":
      await executeCommandWithResponse({
        object,
        command: commandOrAction,
        sendWithBackpressure,
        execute: () =>
          listMiddlewareCommand({
            object,
            secret,
            storage: middlewareStorage,
          }),
        onSuccess: (data) => {
          console.log(`list-middleware: sending response with ${data.count} middleware`);
        },
        errorLogPrefix: "list-middleware ERROR:",
      });
      return true;

    case "get-middleware":
      await executeCommandWithResponse({
        object,
        command: commandOrAction,
        sendWithBackpressure,
        execute: () =>
          getMiddlewareCommand({
            object,
            secret,
            storage: middlewareStorage,
          }),
        errorLogPrefix: "get-middleware ERROR:",
      });
      return true;

    case "save-middleware":
      await executeCommandWithResponse({
        object,
        command: commandOrAction,
        sendWithBackpressure,
        execute: () =>
          saveMiddlewareCommand({
            object,
            secret,
            storage: middlewareStorage,
          }),
        errorLogPrefix: "save-middleware ERROR:",
      });
      return true;

    case "remove-middleware":
      await executeCommandWithResponse({
        object,
        command: commandOrAction,
        sendWithBackpressure,
        execute: () =>
          removeMiddlewareCommand({
            object,
            secret,
            storage: middlewareStorage,
          }),
        errorLogPrefix: "remove-middleware ERROR:",
      });
      return true;

    default:
      return false;
  }
}
