import { notification, orders } from "./constant";
import redis from "./redis.config";

// Handle exact channel messages
redis.on("message", (channel, message) => {
  if (channel === orders.created) {
    const order = JSON.parse(message);
    console.log(`[${channel}] New order received:`, order);
  }
});

// Handle pattern-matched messages
redis.on("pmessage", (pattern, channel, message) => {
  console.log(`[Pattern ${pattern} -> ${channel}]:`, message);
});

async function startSubscriber() {
  await redis.subscribe(orders.created);
  await redis.psubscribe(notification["*"]);
  console.log("ioredis redis listening...");
}

startSubscriber();
