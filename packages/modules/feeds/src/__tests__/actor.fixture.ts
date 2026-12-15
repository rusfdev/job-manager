import { generateId } from "@job-manager/lib";
import type { Actor } from "@job-manager/contracts";
import type { UserId } from "@job-manager/contracts/users";

export function createActor(): Actor {
  return { id: generateId<UserId>() };
}
