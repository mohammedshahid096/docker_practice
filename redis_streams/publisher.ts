import { STREAM_KEY } from "./constant";
import redis from "./redis.config";
import { faker } from "@faker-js/faker";

async function publishMessage() {
  const data = {
    event: "order_creation",
    order: {
      orderId: faker.commerce.isbn(),
      amount: faker.commerce.price(),
      currency: faker.finance.currency().code,
    },
  };

  const stringifyJson = JSON.stringify(data);
  const messageId = await redis.xadd(
    STREAM_KEY,
    "MAXLEN",
    "~",
    "10000",
    "*",
    "data",
    stringifyJson,
  );

  console.log("Published:", messageId);
}

publishMessage();
