import { describe, expect, it } from "vitest";
import { unwrap } from "@job-manager/utils";
import { JobUrlSchema } from "@job-manager/kernel";
import { InvalidJobPostError } from "./errors/invalid-job-post.error.js";
import { JobPost, type JobPostProps } from "./job-post.js";

const VALID_PROPS: JobPostProps = {
  url: JobUrlSchema.parse("https://example.com/jobs/1"),
  position: "Rust Developer",
  description: "<p>Remote team</p>",
};

function createPost(props: Partial<JobPostProps>): JobPost {
  return unwrap(JobPost.create({ ...VALID_PROPS, ...props }));
}

function getCreationError(props: Partial<JobPostProps>): unknown {
  const result = JobPost.create({ ...VALID_PROPS, ...props });
  return result.isOk ? null : result.error;
}

describe("JobPost", () => {
  describe("position", () => {
    it("removes tags and keeps the text", () => {
      const post = createPost({ position: "<b>Rust</b> Developer" });
      expect(post.position).toBe("Rust Developer");
    });

    it("removes scripts with their code", () => {
      const post = createPost({ position: "Rust Developer<script>alert(1)</script>" });
      expect(post.position).toBe("Rust Developer");
    });

    it("is cut to the maximum length", () => {
      const post = createPost({ position: "a".repeat(JobPost.MAX_POSITION_LENGTH + 1) });

      expect(post.position).toHaveLength(JobPost.MAX_POSITION_LENGTH);
    });

    it("rejects a position without text", () => {
      const error = getCreationError({ position: "<script>alert(1)</script>" });
      expect(error).toBeInstanceOf(InvalidJobPostError);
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

    it("is cut to the maximum length", () => {
      const post = createPost({ description: "a".repeat(JobPost.MAX_DESCRIPTION_LENGTH + 1) });

      expect(post.description).toHaveLength(JobPost.MAX_DESCRIPTION_LENGTH);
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
