import { err, ok, type Result, ValueObject } from "@job-manager/common";
import { InvalidVacancyUrlError } from "./errors/invalid-vacancy-url.error.js";

export class VacancyUrl extends ValueObject<{ value: string }> {
  static create(value: string): Result<VacancyUrl, InvalidVacancyUrlError> {
    const url = URL.parse(value);

    if (!url || url.protocol !== "https:") {
      return err(new InvalidVacancyUrlError());
    }

    url.hostname = url.hostname.replace(/^www\./u, "");
    url.pathname = url.pathname.replace(/\/+$/u, "");
    url.hash = "";
    url.search = "";

    const vacancyUrl = new VacancyUrl({ value: url.toString() });

    return ok(vacancyUrl);
  }

  get value(): string {
    return this.props.value;
  }
}
