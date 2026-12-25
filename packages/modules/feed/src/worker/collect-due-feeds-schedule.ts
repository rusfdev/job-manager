import { Injectable, type OnApplicationBootstrap } from "@nestjs/common";
import { InjectQueue } from "@nestjs/bullmq";
import type { Queue } from "bullmq";
import { minutesToMs } from "@job-manager/lib/time";

export const COLLECT_DUE_FEEDS_QUEUE_NAME = "collect-due-feeds";

const COLLECT_DUE_FEEDS_EVERY_MS = minutesToMs(1);

@Injectable()
export class CollectDueFeedsSchedule implements OnApplicationBootstrap {
  constructor(@InjectQueue(COLLECT_DUE_FEEDS_QUEUE_NAME) private readonly queue: Queue) {}

  async onApplicationBootstrap(): Promise<void> {
    await this.queue.upsertJobScheduler(
      "collect-due-feeds",
      { every: COLLECT_DUE_FEEDS_EVERY_MS },
      {
        name: "collect-due-feeds",
        data: {},
        opts: { removeOnComplete: true, removeOnFail: 100 },
      },
    );
  }
}
