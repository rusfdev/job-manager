import { z } from "zod";

export const IsoDate = z.iso.date().brand("IsoDate");
export type IsoDate = z.infer<typeof IsoDate>;

export const IsoTime = z.iso.time().brand("IsoTime");
export type IsoTime = z.infer<typeof IsoTime>;

export const IsoDateTime = z.iso.datetime().brand("IsoDateTime");
export type IsoDateTime = z.infer<typeof IsoDateTime>;
