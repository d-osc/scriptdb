import {
  installPackageCommand,
  listPackagesCommand,
  removePackageCommand,
} from "./packageInfoCommands";
import { executeCommandWithResponse } from "./commandResponse";
import type { SocketCommandSender } from "./socketProtocol";

export async function dispatchPackageInfoCommand(params: {
  object: any;
  commandOrAction: string;
  sendWithBackpressure: SocketCommandSender;
  secret: string;
}) {
  const { object, commandOrAction, sendWithBackpressure, secret } = params;

  switch (commandOrAction) {
    case "list-packages":
      console.log("list-packages command", object);
      await executeCommandWithResponse({
        object,
        command: commandOrAction,
        sendWithBackpressure,
        execute: () =>
          listPackagesCommand({
            object,
            secret,
          }),
        onSuccess: (data) => {
          console.log("list-packages: sending response with", data.count, "packages");
        },
        errorLogPrefix: "list-packages ERROR:",
      });
      return true;

    case "install-package":
      console.log("install-package command", object);
      await executeCommandWithResponse({
        object,
        command: commandOrAction,
        sendWithBackpressure,
        execute: () =>
          installPackageCommand({
            object,
            secret,
          }),
        errorLogPrefix: "install-package ERROR:",
      });
      return true;

    case "remove-package":
      console.log("remove-package command", object);
      await executeCommandWithResponse({
        object,
        command: commandOrAction,
        sendWithBackpressure,
        execute: () =>
          removePackageCommand({
            object,
            secret,
          }),
        errorLogPrefix: "remove-package ERROR:",
      });
      return true;

    default:
      return false;
  }
}
