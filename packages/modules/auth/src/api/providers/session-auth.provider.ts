import { Injectable } from "@nestjs/common";
import {
  AuthenticationRegistry,
  SessionCookieProvider,
  type SessionRecord,
} from "@nestjs/authentication";
import type { Actor } from "@job-manager/kernel";

@Injectable()
export class SessionAuth extends SessionCookieProvider<Actor> {
  constructor(registry: AuthenticationRegistry) {
    super();
    registry.registerProvider(this);
  }

  protected validate(session: SessionRecord): Actor | undefined {
    return session.extra?.actor;
  }
}
