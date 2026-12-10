import type { ValueOf } from "type-fest";
import { z } from "zod";

export const SyncInterval = {
  "5m": 300_000,
  "30m": 1_800_000,
  "1h": 3_600_000,
  "4h": 14_400_000,
  "24h": 86_400_000,
} as const;

export type SyncInterval = ValueOf<typeof SyncInterval>;

export const SyncIntervalSchema = z.enum(SyncInterval).meta({
  id: "SyncInterval",
});

export const DEFAULT_SYNC_INTERVAL = SyncInterval["1h"];
