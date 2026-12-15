import { Injectable, type OnApplicationBootstrap } from "@nestjs/common";
import { InjectQueue } from "@nestjs/bullmq";
import type { Queue } from "bullmq";
import { FEEDS_TICK_QUEUE, TICK_JOB } from "../../infrastructure/queue/feed-queues.js";

const TICK_EVERY_MS = 60_000;

@Injectable()
export class FeedsTickScheduler implements OnApplicationBootstrap {
  constructor(@InjectQueue(FEEDS_TICK_QUEUE) private readonly queue: Queue) {}

  async onApplicationBootstrap(): Promise<void> {
    await this.queue.upsertJobScheduler(
      FEEDS_TICK_QUEUE,
      { every: TICK_EVERY_MS },
      { name: TICK_JOB, opts: { removeOnComplete: true, removeOnFail: 100 } },
    );
  }
}
