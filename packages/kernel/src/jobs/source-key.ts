import { z } from "zod";

export const SourceKey = z.string().brand("SourceKey").meta({ id: "SourceKey" });

export type SourceKey = ReturnType<typeof SourceKey.parse>;
