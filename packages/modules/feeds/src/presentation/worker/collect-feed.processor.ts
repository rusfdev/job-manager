import { Inject, type OnApplicationBootstrap } from "@nestjs/common";
import { Processor, WorkerHost } from "@nestjs/bullmq";
import type { Job } from "bullmq";
import { type Err, err } from "@job-manager/lib";
import { Logger } from "@job-manager/platform";
import {
  CollectFeedHandler,
  type CollectFeedResult,
} from "../../application/commands/collect-feed.js";
import {
  type CollectJobData,
  FEEDS_COLLECT_QUEUE,
} from "../../infrastructure/queue/feed-queues.js";
import { FEEDS_WORKER_OPTIONS, type FeedsWorkerModuleOptions } from "./feeds-worker.options.js";

type CollectOutcome = "ok" | "skipped" | "failed" | "timeout";

type CollectResult = CollectFeedResult | Err<Error>;

@Processor(FEEDS_COLLECT_QUEUE)
export class CollectFeedProcessor extends WorkerHost implements OnApplicationBootstrap {
  constructor(
    private readonly collectFeed: CollectFeedHandler,
    @Inject(FEEDS_WORKER_OPTIONS) private readonly options: FeedsWorkerModuleOptions,
    private readonly logger: Logger,
  ) {
    super();
  }

  onApplicationBootstrap(): void {
    this.worker.concurrency = this.options.concurrency;
  }

  async process(job: Job<CollectJobData>): Promise<void> {
    const { feedId } = job.data;
    const startedAt = performance.now();
    const signal = AbortSignal.timeout(this.options.collectTimeoutMs);

    const result: CollectResult = await this.collectFeed
      .execute({ feedId, signal })
      .catch((error: unknown) => err(error instanceof Error ? error : new Error(String(error))));

    const durationMs = Math.round(performance.now() - startedAt);
    const outcome = this.outcomeOf(result, signal);
    const { posts, rejected } =
      result.isOk && !result.value.skipped ? result.value : { posts: [], rejected: [] };
    const error = result.isOk ? "" : ` error="${result.error.message}"`;

    this.logger.log(
      `Feed collection finished feedId=${feedId} outcome=${outcome} posts=${posts.length} ` +
        `rejected=${rejected.length} durationMs=${durationMs}${error}`,
    );
    if (posts.length > 0) this.logger.debug({ feedId, posts });

    if (!result.isOk) throw result.error;
  }

  private outcomeOf(result: CollectResult, signal: AbortSignal): CollectOutcome {
    if (result.isOk) return result.value.skipped ? "skipped" : "ok";
    return signal.aborted ? "timeout" : "failed";
  }
}
