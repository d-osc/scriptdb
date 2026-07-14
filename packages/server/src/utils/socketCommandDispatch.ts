import * as net from "net";
import * as tls from "tls";
import {
  dispatchDatabaseInfoCommand,
  type MetricsSnapshot,
} from "./databaseInfoDispatch";
import { dispatchApiInfoCommand } from "./apiInfoDispatch";
import { dispatchMiddlewareInfoCommand } from "./middlewareInfoDispatch";
import { dispatchPluginInfoCommand } from "./pluginInfoDispatch";
import { dispatchPackageInfoCommand } from "./packageInfoDispatch";
import { dispatchDockerInfoCommand } from "./dockerInfoDispatch";
import {
  sendUnknownCommandAndClose,
  type CriticalSocketCommandSender,
  type SocketCommandSender,
} from "./socketProtocol";

type LoginCommandHandler = (params: {
  object: any;
  socket: net.Socket | tls.TLSSocket;
  sendWithBackpressure: SocketCommandSender;
  sendCritical: CriticalSocketCommandSender;
}) => Promise<boolean>;

type ScriptCodeCommandHandler = (params: {
  object: any;
  sendWithBackpressure: SocketCommandSender;
  sendCritical: CriticalSocketCommandSender;
}) => Promise<boolean>;

type RunApiCommandHandler = (params: {
  object: any;
  sendWithBackpressure: SocketCommandSender;
  sendCritical: CriticalSocketCommandSender;
}) => Promise<boolean>;

export async function dispatchSocketCommand(params: {
  object: any;
  socket: net.Socket | tls.TLSSocket;
  sendWithBackpressure: SocketCommandSender;
  sendCritical: CriticalSocketCommandSender;
  handleLoginCommand: LoginCommandHandler;
  handleScriptCodeCommand: ScriptCodeCommandHandler;
  handleRunApiCommand: RunApiCommandHandler;
  secret: string;
  storage: any;
  apisStorage: any;
  middlewareStorage: any;
  pluginsStorage: any;
  host: string;
  port: number;
  secure: boolean;
  metrics: MetricsSnapshot;
}): Promise<boolean> {
  const {
    object,
    socket,
    sendWithBackpressure,
    sendCritical,
    handleLoginCommand,
    handleScriptCodeCommand,
    handleRunApiCommand,
    secret,
    storage,
    apisStorage,
    middlewareStorage,
    pluginsStorage,
    host,
    port,
    secure,
    metrics,
  } = params;
  const commandOrAction = object.command || object.action;

  switch (commandOrAction) {
    case "login":
      if (
        await handleLoginCommand({
          object,
          socket,
          sendWithBackpressure,
          sendCritical,
        })
      ) {
        return true;
      }
      return false;

    case "script-code":
      if (
        await handleScriptCodeCommand({
          object,
          sendWithBackpressure,
          sendCritical,
        })
      ) {
        return true;
      }
      return false;

    case "run-api":
      if (
        await handleRunApiCommand({
          object,
          sendWithBackpressure,
          sendCritical,
        })
      ) {
        return true;
      }
      return false;

    default:
      if (
        await dispatchDatabaseInfoCommand({
          object,
          commandOrAction,
          sendWithBackpressure,
          secret,
          storage,
          host,
          port,
          secure,
          metrics,
        })
      ) {
        return false;
      }

      if (
        await dispatchApiInfoCommand({
          object,
          commandOrAction,
          sendWithBackpressure,
          secret,
          apisStorage,
        })
      ) {
        return false;
      }

      if (
        await dispatchMiddlewareInfoCommand({
          object,
          commandOrAction,
          sendWithBackpressure,
          secret,
          middlewareStorage,
        })
      ) {
        return false;
      }

      if (
        await dispatchPluginInfoCommand({
          object,
          commandOrAction,
          sendWithBackpressure,
          secret,
          pluginsStorage,
        })
      ) {
        return false;
      }

      if (
        await dispatchPackageInfoCommand({
          object,
          commandOrAction,
          sendWithBackpressure,
          secret,
        })
      ) {
        return false;
      }

      if (
        await dispatchDockerInfoCommand({
          object,
          commandOrAction,
          sendWithBackpressure,
          secret,
        })
      ) {
        return false;
      }

      sendUnknownCommandAndClose(socket, commandOrAction, object);
      return true;
  }
}