import amqp, { Channel, ChannelModel } from "amqplib";
import { red, yellow, magenta } from "colorette";
import config from "./index.config";
import RabbitMQConsumer from "../services/rabbitmq/consumer.service.js";

let connection: ChannelModel;
let channel: Channel | undefined;
let isShuttingDown = false;

let reconnectAttempts = 0;
const MAX_RECONNECT_ATTEMPTS = 3;

const stopServer = (reason: string): never => {
  if (!isShuttingDown) {
    isShuttingDown = true;
    console.log(`${red("[RabbitMQ]")} ${reason} Shutting down server...`);
    process.exit(1);
  }
  return undefined as never;
};

export const connectRabbitMQ = async (): Promise<void> => {
  try {
    connection = await amqp.connect(config.rabbitmq.URL);

    console.log(`${magenta("[RabbitMQ]")} Channel created successfully.`);

    connection.on("error", (err) => {
      console.log(`${red("[RabbitMQ]")} Connection error:`, err.message);
    });

    connection.on("close", async () => {
      if (isShuttingDown) return;

      console.log(`${yellow("[RabbitMQ]")} Connection closed.`);

      if (reconnectAttempts < MAX_RECONNECT_ATTEMPTS) {
        reconnectAttempts++;

        const delay = Math.min(reconnectAttempts * 500, 2000);

        console.log(
          `${red("[RabbitMQ]")} Reconnecting (${reconnectAttempts}/${MAX_RECONNECT_ATTEMPTS}) in ${delay}ms...`,
        );

        setTimeout(() => {
          connectRabbitMQ();
        }, delay);
      } else {
        console.log(
          `${red("[RabbitMQ]")} Max reconnect attempts reached. Exiting...`,
        );
        stopServer(
          `Max reconnect attempts (${MAX_RECONNECT_ATTEMPTS}) reached after close.`,
        );
      }
    });

    channel = await connection.createChannel();

    reconnectAttempts = 0;

    const rabbitmqConsumer = new RabbitMQConsumer();
    rabbitmqConsumer.loadConsumers();

    console.log(`${magenta("[RabbitMQ]")} Connected successfully.`);
  } catch (error: any) {
    if (isShuttingDown) return;

    console.log(`${red("[RabbitMQ]")} Connection failed:`, error.code);

    if (reconnectAttempts < MAX_RECONNECT_ATTEMPTS) {
      reconnectAttempts++;

      setTimeout(() => {
        connectRabbitMQ();
      }, reconnectAttempts * 2000);
    } else {
      console.log(
        `${red("[RabbitMQ]")} Max Attemps Reached:`,
        reconnectAttempts,
      );
      stopServer(`Max attempts reached (${reconnectAttempts}).`);
    }

    // throw error;
  }
};

export const getRabbitMQChannel = (): Channel => {
  if (!channel) {
    throw new Error("RabbitMQ channel has not been initialized.");
  }

  return channel;
};
