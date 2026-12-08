import { err, ok, type Result, ValueObject } from "@job-manager/common";
import { InvalidJobUrlError } from "./errors/invalid-job-url.error.js";

export class JobUrl extends ValueObject<{ value: string }> {
  static create(value: string): Result<JobUrl, InvalidJobUrlError> {
    const url = URL.parse(value);

    if (!url || url.protocol !== "https:") {
      return err(new InvalidJobUrlError());
    }

    url.hostname = url.hostname.replace(/^www\./u, "");
    url.pathname = url.pathname.replace(/\/+$/u, "");
    url.hash = "";
    url.search = "";

    const jobUrl = new JobUrl({ value: url.toString() });

    return ok(jobUrl);
  }

  get value(): string {
    return this.props.value;
  }
}
