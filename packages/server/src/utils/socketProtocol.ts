import * as net from "net";
import * as tls from "tls";

export type SocketCommandSender = (obj: any) => void;
export type CriticalSocketCommandSender = (obj: any) => Promise<void>;
export type SocketSenders = {
  sendWithBackpressure: SocketCommandSender;
  sendCritical: CriticalSocketCommandSender;
};
export type SocketReceiveState = {
  recvBuf: string;
  messagesReceived: number;
};
export type SocketDataHandlers = SocketSenders & {
  socket: net.Socket | tls.TLSSocket;
  receiveState: SocketReceiveState;
};

export function createSocketSenders(socket: net.Socket | tls.TLSSocket): SocketSenders {
  const sendWithBackpressure: SocketCommandSender = (obj: any) => {
    try {
      const serialized = JSON.stringify(obj) + "\n";
      console.log(
        "sendWithBackpressure: sending message to socket:",
        socket.remoteAddress,
        socket.remotePort,
        ":",
        serialized.trim()
      );
      const ok = socket.write(serialized);
      console.log("sendWithBackpressure: write returned:", ok);
      if (!ok) {
        socket.pause();
        socket.once("drain", () => socket.resume());
      }
    } catch (error) {
      console.error("sendWithBackpressure error:", error);
    }
  };

  const sendCritical: CriticalSocketCommandSender = (obj: any) => {
    return new Promise((resolve, reject) => {
      try {
        const serialized = JSON.stringify(obj) + "\n";
        console.log("sendCritical writing:", serialized.trim());
        socket.write(serialized, (error) => {
          if (error) {
            console.error("sendCritical write error:", error);
            return reject(error);
          }
          console.log("sendCritical write callback called, waiting 50ms...");
          setTimeout(() => {
            console.log("sendCritical resolved after 50ms");
            resolve();
          }, 50);
        });
      } catch (error) {
        console.error("sendCritical exception:", error);
        reject(error);
      }
    });
  };

  return {
    sendWithBackpressure,
    sendCritical,
  };
}

export function sendSocketError(
  sendWithBackpressure: SocketCommandSender,
  message: string
) {
  try {
    sendWithBackpressure({ command: "error", message });
  } catch (e) {}
}

export function tryParseSocketMessage(
  line: string,
  sendWithBackpressure: SocketCommandSender
) {
  try {
    return JSON.parse(line);
  } catch (error) {
    console.error(
      "Invalid JSON from client:",
      (error && (error as Error).message) ? (error as Error).message : error
    );
    sendSocketError(sendWithBackpressure, "INVALID_JSON");
    return null;
  }
}

export function sendUnknownCommandAndClose(
  socket: net.Socket | tls.TLSSocket,
  commandOrAction: string,
  object: any
) {
  console.log("Unknown command:", commandOrAction, "object:", object);
  socket.write(
    JSON.stringify({
      command: "error",
      message: "UNKNOWN_COMMAND",
    }) + "\n"
  );
  socket.end();
}