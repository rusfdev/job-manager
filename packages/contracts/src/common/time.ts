import { z } from "zod";

export const IsoDate = z.iso.date().brand("IsoDate").meta({ id: "IsoDate" });
export type IsoDate = z.infer<typeof IsoDate>;

export const IsoTime = z.iso.time().brand("IsoTime").meta({ id: "IsoTime" });
export type IsoTime = z.infer<typeof IsoTime>;

export const IsoDateTime = z.iso.datetime().brand("IsoDateTime").meta({ id: "IsoDateTime" });
export type IsoDateTime = z.infer<typeof IsoDateTime>;
