import { notification, orders } from "./constant";
import redis from "./redis.config";

async function publishEvents() {
  const order = { orderId: 1042, amount: 79.99, currency: "USD" };

  const receivers = await redis.publish(orders.created, JSON.stringify(order));

  console.log(`Published to orders:created (${receivers} subscriber(s))`);

  await redis.publish(notification.email, "Order #1042 confirmation sent");

  await redis.quit();
}

publishEvents();
