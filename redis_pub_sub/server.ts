import express, { Application, Request, Response } from "express";
import { notification, orders } from "./constant";
import redis from "./redis.config";
import { faker } from "@faker-js/faker";

const app: Application = express();
const PORT = 8000;
const DEVELOPMENT_MODE = "development";

async function startServer(): Promise<void> {
  app.get("/new-order", async (_req: Request, res: Response) => {
    const order = {
      orderId: faker.commerce.isbn(),
      amount: faker.commerce.price,
      currency: faker.finance.currency().code,
    };

    const receivers = await redis.publish(
      orders.created,
      JSON.stringify(order),
    );

    console.log(receivers, "create order publish");
    res.send(true);
  });

  app.listen(PORT, () => {
    console.log("Server Mode : ", DEVELOPMENT_MODE);
    console.log(`Server is running on  : http://localhost:${PORT}`);
  });
}

startServer();
