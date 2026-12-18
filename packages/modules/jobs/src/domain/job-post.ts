import { isEqual } from "lodash-es";
import sanitizeHtml from "sanitize-html";
import { err, ok, type Result } from "@job-manager/lib";
import { ValueObject } from "@job-manager/common";
import { JobDescription, type JobPosition, type JobUrl } from "@job-manager/contracts/jobs";
import { InvalidJobPostError } from "./errors/invalid-job-post-error.js";

export type JobPostProps = {
  url: JobUrl;
  position: JobPosition;
  description: JobDescription;
};

export class JobPost extends ValueObject {
  readonly #props: Readonly<JobPostProps>;

  private constructor(props: JobPostProps) {
    super();
    this.#props = Object.freeze({ ...props });
  }

  static create(props: JobPostProps): Result<JobPost, InvalidJobPostError> {
    const description = JobPost.sanitizeHtml(props.description);

    try {
      const post = new JobPost({
        url: props.url,
        position: props.position,
        description: JobDescription.parse(description),
      });
      return ok(post);
    } catch {
      return err(new InvalidJobPostError());
    }
  }

  static restore(props: JobPostProps): JobPost {
    return new JobPost(props);
  }

  private static sanitizeHtml(html: string): string {
    return sanitizeHtml(html, {
      // oxfmt-ignore
      allowedTags: ["p", "br", "ul", "ol", "li", "strong", "b", "em", "i", "h1", "h2", "h3", "h4", "h5", "h6"],
      allowedAttributes: {},
      // oxfmt-ignore
      nonTextTags: ["script", "style", "textarea", "option", "xmp", "noscript", "template", "iframe", "object", "svg", "math"],
    });
  }

  get url(): JobUrl {
    return this.#props.url;
  }

  get position(): JobPosition {
    return this.#props.position;
  }

  get description(): JobDescription {
    return this.#props.description;
  }

  equals(other: JobPost): boolean {
    return isEqual(this.#props, other.#props);
  }
}
