import { defineId } from "../common/id.js";

export const JobId = defineId("JobId");

export type JobId = ReturnType<typeof JobId.parse>;
