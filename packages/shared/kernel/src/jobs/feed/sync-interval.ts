import { z } from "zod";

export const SyncInterval = z
  .enum({
    "5m": 300_000,
    "30m": 1_800_000,
    "1h": 3_600_000,
    "4h": 14_400_000,
    "24h": 86_400_000,
  })
  .meta({
    id: "SyncInterval",
  });

export type SyncInterval = z.infer<typeof SyncInterval>;

export const DEFAULT_SYNC_INTERVAL = SyncInterval.enum["1h"];
