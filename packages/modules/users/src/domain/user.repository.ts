import type { Email } from "@job-manager/contracts";
import type { User } from "./user.aggregate.js";

export const USER_REPOSITORY = Symbol("UserRepository");

export interface UserRepository {
  existsByEmail(email: Email): Promise<boolean>;
  findByEmail(email: Email): Promise<User | null>;
  save(user: User): Promise<void>;
}
