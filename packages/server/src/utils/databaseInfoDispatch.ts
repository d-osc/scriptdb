import {
  createDatabaseCommand,
  getDatabaseCommand,
  getInfoCommand,
  listDatabasesCommand,
  removeDatabaseCommand,
  renameDatabaseCommand,
  saveDatabaseCommand,
} from "./databaseInfoCommands";
import { executeCommandWithResponse } from "./commandResponse";
import type { SocketCommandSender } from "./socketProtocol";

export type MetricsSnapshot = {
  activeConnections: number;
  bcryptPending: () => number;
  vmPending: () => number;
  validatorPending: () => number;
  vmWorkers: () => number;
  validatorWorkers: () => number;
};

export async function dispatchDatabaseInfoCommand(params: {
  object: any;
  commandOrAction: string;
  sendWithBackpressure: SocketCommandSender;
  secret: string;
  storage: any;
  host: string;
  port: number;
  secure: boolean;
  metrics: MetricsSnapshot;
}) {
  const {
    object,
    commandOrAction,
    sendWithBackpressure,
    secret,
    storage,
    host,
    port,
    secure,
    metrics,
  } = params;

  switch (commandOrAction) {
    case "create-db":
      console.log("create-db command", object);
      await executeCommandWithResponse({
        object,
        command: commandOrAction,
        sendWithBackpressure,
        execute: () =>
          createDatabaseCommand({
            object,
            secret,
            storage,
          }),
      });
      return true;

    case "list-dbs":
      console.log("list-dbs command", object);
      await executeCommandWithResponse({
        object,
        command: commandOrAction,
        sendWithBackpressure,
        execute: () =>
          listDatabasesCommand({
            object,
            secret,
            storage,
          }),
        onSuccess: (data) => {
          console.log("list-dbs: sending response with", data.count, "databases");
        },
        errorLogPrefix: "list-dbs ERROR:",
      });
      return true;

    case "remove-db":
      console.log("remove-db command", object);
      await executeCommandWithResponse({
        object,
        command: commandOrAction,
        sendWithBackpressure,
        execute: () =>
          removeDatabaseCommand({
            object,
            secret,
            storage,
          }),
        errorLogPrefix: "remove-db ERROR:",
      });
      return true;

    case "rename-db":
      console.log("rename-db command", object);
      await executeCommandWithResponse({
        object,
        command: commandOrAction,
        sendWithBackpressure,
        execute: () =>
          renameDatabaseCommand({
            object,
            secret,
            storage,
          }),
        errorLogPrefix: "rename-db ERROR:",
      });
      return true;

    case "get-db":
      console.log("get-db command", object);
      await executeCommandWithResponse({
        object,
        command: commandOrAction,
        sendWithBackpressure,
        execute: () =>
          getDatabaseCommand({
            object,
            secret,
            storage,
          }),
        errorLogPrefix: "get-db ERROR:",
      });
      return true;

    case "save-db":
    case "update-db":
      console.log(`${commandOrAction} command`, object);
      await executeCommandWithResponse({
        object,
        command: commandOrAction,
        sendWithBackpressure,
        execute: () =>
          saveDatabaseCommand({
            object,
            secret,
            storage,
            updateOnly: commandOrAction === "update-db",
          }),
        errorLogPrefix: `${commandOrAction} ERROR:`,
      });
      return true;

    case "get-info":
      console.log("get-info command", object);
      await executeCommandWithResponse({
        object,
        command: commandOrAction,
        sendWithBackpressure,
        execute: () =>
          getInfoCommand({
            object,
            secret,
            storage,
            host,
            port,
            secure,
            metrics,
          }),
        errorLogPrefix: "get-info ERROR:",
      });
      return true;

    default:
      return false;
  }
}