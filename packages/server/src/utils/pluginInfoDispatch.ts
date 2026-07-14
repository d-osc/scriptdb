import {
  createPluginCommand,
  getPluginCommand,
  listPluginsCommand,
  removePluginCommand,
  renamePluginCommand,
  savePluginCommand,
} from "./pluginInfoCommands";
import { executeCommandWithResponse } from "./commandResponse";
import type { SocketCommandSender } from "./socketProtocol";

export async function dispatchPluginInfoCommand(params: {
  object: any;
  commandOrAction: string;
  sendWithBackpressure: SocketCommandSender;
  secret: string;
  pluginsStorage: any;
}) {
  const {
    object,
    commandOrAction,
    sendWithBackpressure,
    secret,
    pluginsStorage,
  } = params;

  switch (commandOrAction) {
    case "create-plugin":
      console.log("create-plugin command", object);
      await executeCommandWithResponse({
        object,
        command: commandOrAction,
        sendWithBackpressure,
        execute: () =>
          createPluginCommand({
            object,
            secret,
            storage: pluginsStorage,
          }),
      });
      return true;

    case "list-plugins":
      console.log("list-plugins command", object);
      await executeCommandWithResponse({
        object,
        command: commandOrAction,
        sendWithBackpressure,
        execute: () =>
          listPluginsCommand({
            object,
            secret,
            storage: pluginsStorage,
          }),
        onSuccess: (data) => {
          console.log("list-plugins: sending response with", data.count, "plugins");
        },
        errorLogPrefix: "list-plugins ERROR:",
      });
      return true;

    case "remove-plugin":
      console.log("remove-plugin command", object);
      await executeCommandWithResponse({
        object,
        command: commandOrAction,
        sendWithBackpressure,
        execute: () =>
          removePluginCommand({
            object,
            secret,
            storage: pluginsStorage,
          }),
        errorLogPrefix: "remove-plugin ERROR:",
      });
      return true;

    case "rename-plugin":
      console.log("rename-plugin command", object);
      await executeCommandWithResponse({
        object,
        command: commandOrAction,
        sendWithBackpressure,
        execute: () =>
          renamePluginCommand({
            object,
            secret,
            storage: pluginsStorage,
          }),
        errorLogPrefix: "rename-plugin ERROR:",
      });
      return true;

    case "get-plugin":
      console.log("get-plugin command", object);
      await executeCommandWithResponse({
        object,
        command: commandOrAction,
        sendWithBackpressure,
        execute: () =>
          getPluginCommand({
            object,
            secret,
            storage: pluginsStorage,
          }),
        errorLogPrefix: "get-plugin ERROR:",
      });
      return true;

    case "save-plugin":
    case "update-plugin":
      console.log(`${commandOrAction} command`, object);
      await executeCommandWithResponse({
        object,
        command: commandOrAction,
        sendWithBackpressure,
        execute: () =>
          savePluginCommand({
            object,
            secret,
            storage: pluginsStorage,
            updateOnly: commandOrAction === "update-plugin",
          }),
        errorLogPrefix: `${commandOrAction} ERROR:`,
      });
      return true;

    default:
      return false;
  }
}
