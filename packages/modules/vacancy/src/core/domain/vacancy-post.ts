import { isEqual } from "lodash-es";
import sanitizeHtml from "sanitize-html";
import { err, ok, type Result } from "@job-manager/lib/result";
import { ValueObject } from "@job-manager/common";
import { VacancyDescription, type VacancyPosition, type VacancyUrl } from "@job-manager/contract";
import { InvalidVacancyPostError } from "./errors/invalid-vacancy-post-error.js";

export type VacancyPostProps = {
  url: VacancyUrl;
  position: VacancyPosition;
  description: VacancyDescription;
};

export class VacancyPost extends ValueObject {
  readonly #props: Readonly<VacancyPostProps>;

  private constructor(props: VacancyPostProps) {
    super();
    this.#props = Object.freeze({ ...props });
  }

  static create(props: VacancyPostProps): Result<VacancyPost, InvalidVacancyPostError> {
    const description = VacancyPost.sanitizeHtml(props.description);

    try {
      const post = new VacancyPost({
        url: props.url,
        position: props.position,
        description: VacancyDescription.parse(description),
      });
      return ok(post);
    } catch {
      return err(new InvalidVacancyPostError());
    }
  }

  static restore(props: VacancyPostProps): VacancyPost {
    return new VacancyPost(props);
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

  get url(): VacancyUrl {
    return this.#props.url;
  }

  get position(): VacancyPosition {
    return this.#props.position;
  }

  get description(): VacancyDescription {
    return this.#props.description;
  }

  equals(other: VacancyPost): boolean {
    return isEqual(this.#props, other.#props);
  }
}
