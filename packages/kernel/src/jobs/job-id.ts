import { z } from "zod";

export const JobId = z.uuid().brand("JobId").meta({ id: "JobId" });

export type JobId = ReturnType<typeof JobId.parse>;
