import { describe, expect, it } from "vitest";
import { unwrap } from "@job-manager/lib/result";
import { VacancyDescription, VacancyPosition, VacancyUrl } from "@job-manager/contract";
import { InvalidVacancyPostError } from "./errors/invalid-vacancy-post-error.js";
import { VacancyPost, type VacancyPostProps } from "./vacancy-post.js";

type VacancyPostFields = Partial<Record<"position" | "description", string>>;

function props({
  position = "Rust Developer",
  description = "<p>Remote team</p>",
}: VacancyPostFields): VacancyPostProps {
  return {
    url: VacancyUrl.parse("https://example.com/jobs/1"),
    position: VacancyPosition.parse(position),
    description: VacancyDescription.parse(description),
  };
}

function createPost(fields: VacancyPostFields): VacancyPost {
  return unwrap(VacancyPost.create(props(fields)));
}

function getCreationError(fields: VacancyPostFields): unknown {
  const result = VacancyPost.create(props(fields));
  return result.isOk ? null : result.error;
}

describe("VacancyPost", () => {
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
      const post = createPost({ description: "a".repeat(10_000) });
      expect(post.description).toHaveLength(10_000);
    });

    it("rejects a valid description that exceeds the maximum length after sanitizing", () => {
      const error = getCreationError({
        description: `${"a".repeat(10_000 - 1)}&`,
      });
      expect(error).toBeInstanceOf(InvalidVacancyPostError);
    });

    it("rejects a description without content", () => {
      const error = getCreationError({ description: "<script>alert(1)</script>" });
      expect(error).toBeInstanceOf(InvalidVacancyPostError);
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
