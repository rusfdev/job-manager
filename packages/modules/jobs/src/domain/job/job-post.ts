import sanitizeHtml from "sanitize-html";
import { err, ok, type Result } from "@job-manager/utils";
import { ValueObject } from "@job-manager/kernel";
import { InvalidJobPostError } from "./errors/invalid-job-post.error.js";
import type { JobUrl } from "./job-url.js";

export type JobPostProps = {
  url: JobUrl;
  position: string;
  description: string;
};

export class JobPost extends ValueObject {
  static readonly MAX_POSITION_LENGTH = 200;
  static readonly MAX_DESCRIPTION_LENGTH = 50_000;

  readonly #url: JobUrl;
  readonly #position: string;
  readonly #description: string;

  private constructor({ url, position, description }: JobPostProps) {
    super();
    this.#url = url;
    this.#position = position;
    this.#description = description;
  }

  static create(props: JobPostProps): Result<JobPost, InvalidJobPostError> {
    const position = JobPost.sanitizePosition(props.position);
    const description = JobPost.sanitizeDescription(props.description);
    if (!position || !description) return err(new InvalidJobPostError());
    return ok(new JobPost({ url: props.url, position, description }));
  }

  static restore(props: JobPostProps): JobPost {
    return new JobPost(props);
  }

  private static sanitizePosition(position: string): string {
    return sanitizeHtml(position.slice(0, JobPost.MAX_POSITION_LENGTH), {
      allowedTags: [],
      allowedAttributes: {},
    }).trim();
  }

  private static sanitizeDescription(description: string): string {
    return sanitizeHtml(description.slice(0, JobPost.MAX_DESCRIPTION_LENGTH), {
      allowedTags: ["p", "br", "ul", "ol", "li", "strong", "b", "em", "i", "h3", "h4", "h5", "h6"],
      allowedAttributes: {},
      nonTextTags: [
        "script",
        "style",
        "textarea",
        "option",
        "xmp",
        "noscript",
        "template",
        "iframe",
        "object",
        "svg",
        "math",
      ],
    }).trim();
  }

  get url(): JobUrl {
    return this.#url;
  }

  get position(): string {
    return this.#position;
  }

  get description(): string {
    return this.#description;
  }

  equals(other: JobPost): boolean {
    return (
      this.#url.equals(other.#url) &&
      this.#position === other.#position &&
      this.#description === other.#description
    );
  }
}
