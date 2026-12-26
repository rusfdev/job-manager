import { assert, describe, expect, it } from "vitest";
import { unwrap } from "@job-manager/lib/result";
import { VacancyDescription, VacancyPosition, VacancyUrl } from "@job-manager/contract";
import { InvalidVacancyPostError } from "./errors/invalid-vacancy-post-error.js";
import { VacancyPost, type VacancyPostProps } from "./vacancy-post.js";

const PROPS: VacancyPostProps = {
  url: VacancyUrl.decode("https://example.com/jobs/1"),
  position: VacancyPosition.decode("Rust Developer"),
  description: VacancyDescription.decode("<p>Remote team</p>"),
};

describe("VacancyPost", () => {
  it("keeps special characters in the position", () => {
    const position = VacancyPosition.decode("R&D Engineer, C++ <senior>");

    const post = unwrap(VacancyPost.create({ ...PROPS, position }));

    expect(post.position).toBe(position);
  });

  it.each([
    {
      rule: "keeps allowed tags without their attributes",
      description: '<p onclick="alert(1)"><strong>Remote</strong></p>',
      sanitized: "<p><strong>Remote</strong></p>",
    },
    {
      rule: "removes scripts and styles with their content",
      description: "<p>Remote</p><script>alert(1)</script><style>p {}</style>",
      sanitized: "<p>Remote</p>",
    },
    {
      rule: "removes a disallowed tag and keeps its text",
      description: '<p><a href="javascript:alert(1)">Apply</a></p>',
      sanitized: "<p>Apply</p>",
    },
    {
      rule: "escapes special characters",
      description: "Salary 5 < 7k & bonus",
      sanitized: "Salary 5 &lt; 7k &amp; bonus",
    },
  ])("$rule in the description", ({ description, sanitized }) => {
    const post = unwrap(
      VacancyPost.create({ ...PROPS, description: VacancyDescription.decode(description) }),
    );

    expect(post.description).toBe(sanitized);
  });

  it("returns InvalidVacancyPostError for a description that is too long after sanitizing", () => {
    const { maxLength } = VacancyDescription;
    assert(maxLength);
    const description = VacancyDescription.decode("&".padEnd(maxLength, "a"));

    const result = VacancyPost.create({ ...PROPS, description });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(InvalidVacancyPostError);
  });

  it("returns InvalidVacancyPostError for a description without content", () => {
    const description = VacancyDescription.decode("<script>alert(1)</script>");

    const result = VacancyPost.create({ ...PROPS, description });

    assert(!result.isOk);
    expect(result.error).toBeInstanceOf(InvalidVacancyPostError);
  });

  it("is equal to a post with the same values", () => {
    const post = VacancyPost.restore(PROPS);
    const samePost = VacancyPost.restore({ ...PROPS });

    expect(post.equals(samePost)).toBe(true);
  });

  it.each<Partial<VacancyPostProps>>([
    { url: VacancyUrl.decode("https://example.com/jobs/2") },
    { position: VacancyPosition.decode("Go Developer") },
    { description: VacancyDescription.decode("<p>Office in Kyiv</p>") },
  ])("is not equal to a post with another value in %o", (difference) => {
    const post = VacancyPost.restore(PROPS);
    const anotherPost = VacancyPost.restore({ ...PROPS, ...difference });

    expect(post.equals(anotherPost)).toBe(false);
  });
});
