import { z } from "zod";

export const SourceKey = z.string().min(1).max(100).brand("SourceKey").meta({ id: "SourceKey" });

export type SourceKey = ReturnType<typeof SourceKey.parse>;
