import { z } from "zod";

type JobMap = Record<string, z.ZodType>;

type JobSchema<T extends JobMap> = {
  [K in keyof T & string]: z.ZodObject<{ name: z.ZodLiteral<K>; data: T[K] }>;
}[keyof T & string];

type AnyQueueSchema = z.ZodType<{ name: string; data: unknown }>;

export const defineQueueSchema = <const T extends JobMap>(jobs: T) => {
  const options = Object.entries(jobs).map(([name, data]) =>
    z.object({ name: z.literal(name), data }),
  );
  return z.discriminatedUnion("name", options as [JobSchema<T>, ...JobSchema<T>[]]);
};

export type QueueJob<Schema extends AnyQueueSchema> = z.infer<Schema>;

export type QueueJobName<Schema extends AnyQueueSchema> = QueueJob<Schema>["name"];

export interface Queue<Schema extends AnyQueueSchema> {
  add(job: QueueJob<Schema>): Promise<void>;
  addBulk(jobs: readonly QueueJob<Schema>[]): Promise<void>;
}
