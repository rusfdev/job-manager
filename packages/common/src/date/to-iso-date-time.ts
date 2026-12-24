import { IsoDateTime } from "@job-manager/contract";

export function toIsoDateTime(date: Date): IsoDateTime {
  return IsoDateTime.decode(date.toISOString());
}
