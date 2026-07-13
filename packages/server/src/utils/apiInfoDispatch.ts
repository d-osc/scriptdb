import {
  createApiCommand,
  getApiCommand,
  listApisCommand,
  removeApiCommand,
  saveApiCommand,
} from "./apiInfoCommands";
import { executeCommandWithResponse } from "./commandResponse";
import type { SocketCommandSender } from "./socketProtocol";

export async function dispatchApiInfoCommand(params: {
  object: any;
  commandOrAction: string;
  sendWithBackpressure: SocketCommandSender;
  secret: string;
  apisStorage: any;
}) {
  const {
    object,
    commandOrAction,
    sendWithBackpressure,
    secret,
    apisStorage,
  } = params;

  switch (commandOrAction) {
    case "create-api":
      console.log("create-api command", object);
      await executeCommandWithResponse({
        object,
        command: commandOrAction,
        sendWithBackpressure,
        execute: () =>
          createApiCommand({
            object,
            secret,
            storage: apisStorage,
          }),
        errorLogPrefix: "create-api ERROR:",
      });
      return true;

    case "list-apis":
      await executeCommandWithResponse({
        object,
        command: commandOrAction,
        sendWithBackpressure,
        execute: () =>
          listApisCommand({
            object,
            secret,
            storage: apisStorage,
          }),
        onSuccess: (data) => {
          console.log(`list-apis: sending response with ${data.count} apis`);
        },
        errorLogPrefix: "list-apis ERROR:",
      });
      return true;

    case "get-api":
      await executeCommandWithResponse({
        object,
        command: commandOrAction,
        sendWithBackpressure,
        execute: () =>
          getApiCommand({
            object,
            secret,
            storage: apisStorage,
          }),
        errorLogPrefix: "get-api ERROR:",
      });
      return true;

    case "save-api":
      await executeCommandWithResponse({
        object,
        command: commandOrAction,
        sendWithBackpressure,
        execute: () =>
          saveApiCommand({
            object,
            secret,
            storage: apisStorage,
          }),
        errorLogPrefix: "save-api ERROR:",
      });
      return true;

    case "remove-api":
      await executeCommandWithResponse({
        object,
        command: commandOrAction,
        sendWithBackpressure,
        execute: () =>
          removeApiCommand({
            object,
            secret,
            storage: apisStorage,
          }),
        errorLogPrefix: "remove-api ERROR:",
      });
      return true;

    default:
      return false;
  }
}
