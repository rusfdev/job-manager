import { defineId } from "../common/id.js";

export const UserId = defineId("UserId");

export type UserId = ReturnType<typeof UserId.parse>;
