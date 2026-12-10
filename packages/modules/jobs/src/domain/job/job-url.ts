import { err, ok, type Result } from "@job-manager/utils";
import { ValueObject } from "@job-manager/kernel";
import { InvalidJobUrlError } from "./errors/invalid-job-url.error.js";

export class JobUrl extends ValueObject {
  readonly #value: string;

  private constructor(value: string) {
    super();
    this.#value = value;
  }

  static create(value: string): Result<JobUrl, InvalidJobUrlError> {
    const url = URL.parse(value);

    if (!url || url.protocol !== "https:") {
      return err(new InvalidJobUrlError());
    }

    url.hostname = url.hostname.replace(/^www\./u, "");
    url.pathname = url.pathname.replace(/\/+$/u, "");
    url.hash = "";
    url.search = "";

    return ok(new JobUrl(url.toString()));
  }

  static restore(value: string): JobUrl {
    return new JobUrl(value);
  }

  get value(): string {
    return this.#value;
  }

  equals(other: JobUrl): boolean {
    return this.#value === other.#value;
  }
}
