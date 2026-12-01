import { Injectable } from "@nestjs/common";
import { PasswordHasher as AuthPasswordHasher } from "@nestjs/authentication";
import { PasswordHasher } from "../application/ports/password-hasher.js";

@Injectable()
export class PasswordHasherAdapter implements PasswordHasher {
  constructor(private readonly hasher: AuthPasswordHasher) {}

  hash(password: string): Promise<string> {
    return this.hasher.hash(password);
  }

  verify(password: string, hash: string | undefined): Promise<boolean> {
    return this.hasher.verify(password, hash);
  }

  needsRehash(hash: string): boolean {
    return this.hasher.needsRehash(hash);
  }
}
