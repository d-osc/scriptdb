import {
  buildDockerImageCommand,
  createDefaultDockerRuntimeConfig,
  listDockerImagesCommand,
  listDockerContainersCommand,
  runDockerImageCommand,
  stopDockerContainerCommand,
  removeDockerImageCommand,
} from "@scriptdb/app-docker-api";
import { executeCommandWithResponse } from "./commandResponse";
import type { SocketCommandSender } from "./socketProtocol";

export async function dispatchDockerInfoCommand(params: {
  object: any;
  commandOrAction: string;
  sendWithBackpressure: SocketCommandSender;
  secret: string;
}) {
  const { object, commandOrAction, sendWithBackpressure, secret } = params;

  switch (commandOrAction) {
    case "build-docker-image":
      console.log("build-docker-image command", object?.id);
      await executeCommandWithResponse({
        object,
        command: commandOrAction,
        sendWithBackpressure,
        execute: () =>
          buildDockerImageCommand({
            object,
            secret,
            sendWithBackpressure,
          }),
        onSuccess: (data) => {
          console.log("build-docker-image complete:", data.fullTag);
        },
        errorLogPrefix: "build-docker-image ERROR:",
      });
      return true;

    case "list-docker-images":
      await executeCommandWithResponse({
        object,
        command: commandOrAction,
        sendWithBackpressure,
        execute: () => listDockerImagesCommand({ object, secret }),
        errorLogPrefix: "list-docker-images ERROR:",
      });
      return true;

    case "list-docker-containers": {
      const imageRef = object?.data?.imageRef;
      await executeCommandWithResponse({
        object,
        command: commandOrAction,
        sendWithBackpressure,
        execute: () => listDockerContainersCommand({ object, secret, imageRef }),
        errorLogPrefix: "list-docker-containers ERROR:",
      });
      return true;
    }

    case "run-docker-image": {
      const imageRef = object?.data?.imageRef;
      const runtimeConfig = object?.data?.runtimeConfig || createDefaultDockerRuntimeConfig();
      await executeCommandWithResponse({
        object,
        command: commandOrAction,
        sendWithBackpressure,
        execute: () => runDockerImageCommand({ object, secret, imageRef, runtimeConfig }),
        errorLogPrefix: "run-docker-image ERROR:",
      });
      return true;
    }

    case "stop-docker-container": {
      const containerId = object?.data?.containerId;
      await executeCommandWithResponse({
        object,
        command: commandOrAction,
        sendWithBackpressure,
        execute: () => stopDockerContainerCommand({ object, secret, containerId }),
        errorLogPrefix: "stop-docker-container ERROR:",
      });
      return true;
    }

    case "remove-docker-image": {
      const imageRef = object?.data?.imageRef;
      const removeDependentContainers = object?.data?.removeDependentContainers === true;
      await executeCommandWithResponse({
        object,
        command: commandOrAction,
        sendWithBackpressure,
        execute: () => removeDockerImageCommand({
          object,
          secret,
          imageRef,
          removeDependentContainers,
        }),
        errorLogPrefix: "remove-docker-image ERROR:",
      });
      return true;
    }

    default:
      return false;
  }
}
