import * as net from "net";
import * as tls from "tls";
import {
  dispatchDatabaseInfoCommand,
  type MetricsSnapshot,
} from "./databaseInfoDispatch";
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

export async function dispatchSocketCommand(params: {
  object: any;
  socket: net.Socket | tls.TLSSocket;
  sendWithBackpressure: SocketCommandSender;
  sendCritical: CriticalSocketCommandSender;
  handleLoginCommand: LoginCommandHandler;
  handleScriptCodeCommand: ScriptCodeCommandHandler;
  secret: string;
  storage: any;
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
    secret,
    storage,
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

      sendUnknownCommandAndClose(socket, commandOrAction, object);
      return true;
  }
}