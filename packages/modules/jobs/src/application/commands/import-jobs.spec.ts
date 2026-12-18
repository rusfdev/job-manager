import { describe, expect, it, vi } from "vitest";
import { generateId, unwrap } from "@job-manager/lib";
import { JobDescription, JobPosition, JobUrl } from "@job-manager/contracts/jobs";
import type { UserId } from "@job-manager/contracts/users";
import { InMemoryJobRepository } from "../../__tests__/in-memory-job-repository.js";
import { JobPost } from "../../domain/job-post.js";
import { Job } from "../../domain/job.js";
import { type ImportJobPost, ImportJobsHandler } from "./import-jobs.js";

function post(url: string, description = "<p>Remote team</p>"): ImportJobPost {
  return {
    url: JobUrl.parse(url),
    position: JobPosition.parse("Rust Developer"),
    description: JobDescription.parse(description),
  };
}

function setup() {
  const ownerId = generateId<UserId>();
  const jobs = new InMemoryJobRepository();
  const handler = new ImportJobsHandler(jobs);
  return { ownerId, jobs, handler };
}

describe("ImportJobsHandler", () => {
  it("creates jobs for valid posts of the owner", async () => {
    const { ownerId, jobs, handler } = setup();

    const result = await handler.execute({
      ownerId,
      posts: [post("https://example.com/jobs/1"), post("https://example.com/jobs/2")],
    });

    expect(result).toEqual({ created: 2, duplicates: 0, rejected: 0 });
    expect(jobs.jobs.map((job) => [job.ownerId, job.post.url, job.status])).toEqual([
      [ownerId, "https://example.com/jobs/1", "new"],
      [ownerId, "https://example.com/jobs/2", "new"],
    ]);
  });

  it("counts posts that already exist as duplicates", async () => {
    const { ownerId, jobs, handler } = setup();
    const existing = post("https://example.com/jobs/1");
    await jobs.save(Job.create({ ownerId, post: unwrap(JobPost.create(existing)) }));

    const result = await handler.execute({
      ownerId,
      posts: [existing, post("https://example.com/jobs/2")],
    });

    expect(result).toEqual({ created: 1, duplicates: 1, rejected: 0 });
    expect(jobs.jobs).toHaveLength(2);
  });

  it("counts a post repeated in one import as a duplicate", async () => {
    const { ownerId, jobs, handler } = setup();
    const repeated = post("https://example.com/jobs/1");

    const result = await handler.execute({ ownerId, posts: [repeated, repeated] });

    expect(result).toEqual({ created: 1, duplicates: 1, rejected: 0 });
    expect(jobs.jobs).toHaveLength(1);
  });

  it("rejects invalid posts and imports the rest", async () => {
    const { ownerId, jobs, handler } = setup();

    const result = await handler.execute({
      ownerId,
      posts: [
        post("https://example.com/jobs/1", "<script>alert(1)</script>"),
        post("https://example.com/jobs/2"),
      ],
    });

    expect(result).toEqual({ created: 1, duplicates: 0, rejected: 1 });
    expect(jobs.jobs.map((job) => job.post.url)).toEqual(["https://example.com/jobs/2"]);
  });

  it("inserts all valid posts with one insertMany call", async () => {
    const { ownerId, jobs, handler } = setup();
    const insertMany = vi.spyOn(jobs, "insertMany");

    await handler.execute({
      ownerId,
      posts: [post("https://example.com/jobs/1"), post("https://example.com/jobs/2")],
    });

    expect(insertMany).toHaveBeenCalledTimes(1);
    expect(insertMany.mock.calls[0]?.[0]).toHaveLength(2);
  });
});
