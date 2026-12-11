import { describe, expect, it } from "vitest";
import { unwrap } from "@job-manager/utils";
import {
  JOB_DESCRIPTION_MAX_LENGTH,
  JobDescriptionSchema,
  JobPositionSchema,
  JobUrlSchema,
} from "@job-manager/kernel";
import { InvalidJobPostError } from "./errors/invalid-job-post.error.js";
import { JobPost, type JobPostProps } from "./job-post.js";

type JobPostFields = Partial<Record<"position" | "description", string>>;

function props({
  position = "Rust Developer",
  description = "<p>Remote team</p>",
}: JobPostFields): JobPostProps {
  return {
    url: JobUrlSchema.parse("https://example.com/jobs/1"),
    position: JobPositionSchema.parse(position),
    description: JobDescriptionSchema.parse(description),
  };
}

function createPost(fields: JobPostFields): JobPost {
  return unwrap(JobPost.create(props(fields)));
}

function getCreationError(fields: JobPostFields): unknown {
  const result = JobPost.create(props(fields));
  return result.isOk ? null : result.error;
}

describe("JobPost", () => {
  describe("position", () => {
    it("keeps the position as given", () => {
      const post = createPost({ position: "R&D Engineer, C++ <senior>" });
      expect(post.position).toBe("R&D Engineer, C++ <senior>");
    });
  });

  describe("description", () => {
    it("keeps allowed tags and removes their attributes", () => {
      const post = createPost({ description: '<p onclick="alert(1)"><strong>Remote</strong></p>' });
      expect(post.description).toBe("<p><strong>Remote</strong></p>");
    });

    it("removes scripts and styles with their content", () => {
      const post = createPost({
        description: "<p>Remote</p><script>alert(1)</script><style>p {}</style>",
      });
      expect(post.description).toBe("<p>Remote</p>");
    });

    it("removes disallowed tags and keeps their text", () => {
      const post = createPost({ description: '<p><a href="javascript:alert(1)">Apply</a></p>' });
      expect(post.description).toBe("<p>Apply</p>");
    });

    it("escapes plain text", () => {
      const post = createPost({ description: "Salary 5 < 7k & bonus" });
      expect(post.description).toBe("Salary 5 &lt; 7k &amp; bonus");
    });

    it("accepts a description at the maximum length", () => {
      const post = createPost({ description: "a".repeat(JOB_DESCRIPTION_MAX_LENGTH) });
      expect(post.description).toHaveLength(JOB_DESCRIPTION_MAX_LENGTH);
    });

    it("rejects a valid description that exceeds the maximum length after sanitizing", () => {
      const error = getCreationError({
        description: `${"a".repeat(JOB_DESCRIPTION_MAX_LENGTH - 1)}&`,
      });
      expect(error).toBeInstanceOf(InvalidJobPostError);
    });

    it("rejects a description without content", () => {
      const error = getCreationError({ description: "<script>alert(1)</script>" });
      expect(error).toBeInstanceOf(InvalidJobPostError);
    });
  });

  describe("equals", () => {
    it("is true for posts with the same sanitized values", () => {
      const post = createPost({ description: '<p class="lead">Remote team</p>' });
      const samePost = createPost({ description: "<p>Remote team</p>" });
      expect(post.equals(samePost)).toBe(true);
    });

    it("is false for posts with different values", () => {
      const post = createPost({ position: "Rust Developer" });
      const otherPost = createPost({ position: "Go Developer" });
      expect(post.equals(otherPost)).toBe(false);
    });
  });
});
