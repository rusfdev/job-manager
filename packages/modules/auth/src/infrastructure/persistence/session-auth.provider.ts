import { Injectable } from "@nestjs/common";
import {
  AuthenticationRegistry,
  SessionCookieProvider,
  type SessionRecord,
} from "@nestjs/authentication";
import type { Actor } from "@job-manager/contracts";

declare module "@nestjs/authentication" {
  interface AuthenticationTypes {
    user: Actor;
    sessionExtra: {
      actor: Actor;
    };
  }
}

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
