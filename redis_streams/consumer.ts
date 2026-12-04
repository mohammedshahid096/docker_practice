import { STREAM_KEY, GROUP_NAME, CONSUMER_NAME } from "./constant";
import redis from "./redis.config";

const consumerRedis = redis.duplicate();

async function ensureGroup() {
  try {
    await consumerRedis.xgroup(
      "CREATE",
      STREAM_KEY,
      GROUP_NAME,
      "$",
      "MKSTREAM",
    );
  } catch (err: unknown) {
    if (!(err instanceof Error) || !err.message.includes("BUSYGROUP")) {
      throw err;
    }
  }
}

function parseEntries(
  raw: unknown,
): Array<{ id: string; data: Record<string, string> }> {
  if (!Array.isArray(raw)) return [];
  const result: Array<{ id: string; data: Record<string, string> }> = [];

  for (const streamTuple of raw) {
    if (!Array.isArray(streamTuple) || !Array.isArray(streamTuple[1])) continue;
    for (const [id, fields] of streamTuple[1]) {
      const parsed: Record<string, string> = {};
      if (Array.isArray(fields)) {
        for (let i = 0; i < fields.length; i += 2) {
          parsed[String(fields[i])] = String(fields[i + 1]);
        }
      }
      result.push({ id: String(id), data: parsed });
    }
  }

  return result;
}

async function processOrder(rawJson: string) {
  const event = JSON.parse(rawJson);
  console.log(`[${CONSUMER_NAME}] Processed ${event.event}:`, event.order);
}

let running = true;

async function startConsumer() {
  await ensureGroup();

  while (running) {
    try {
      const response = await consumerRedis.xreadgroup(
        "GROUP",
        GROUP_NAME,
        CONSUMER_NAME,
        "COUNT",
        "10",
        "BLOCK",
        "2000",
        "STREAMS",
        STREAM_KEY,
        ">",
      );

      for (const entry of parseEntries(response)) {
        if (!entry.data.data) continue;
        await processOrder(entry.data.data);

        await consumerRedis.xack(STREAM_KEY, GROUP_NAME, entry.id);
      }
    } catch (err) {
      if (running) {
        console.error("Consumer loop error:", err);
      }
    }
  }
}

startConsumer();
