import { z } from "zod";

export const IsoDateTime = z.iso.datetime().brand("IsoDateTime");
export type IsoDateTime = z.infer<typeof IsoDateTime>;

export function toIsoDateTime(date: Date): IsoDateTime {
  return IsoDateTime.decode(date.toISOString());
}
