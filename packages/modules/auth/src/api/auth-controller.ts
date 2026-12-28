import { Controller, ForbiddenException, UseFilters } from "@nestjs/common";
import { CurrentUser, Public, SignInService } from "@nestjs/authentication";
import { minutes, Throttle } from "@nestjs/throttler";
import { Implement } from "@orpc/nest";
import { implement, ORPCError } from "@orpc/server";
import { assertNever } from "@job-manager/lib/assert";
import { OrpcExceptionFilter } from "@job-manager/common";
import { type Actor, contract, type UserId } from "@job-manager/contract";
import { CreateUserHandler, GetUserHandler, VerifyCredentialsHandler } from "../core/index.js";

@Controller()
@UseFilters(OrpcExceptionFilter)
export class AuthController {
  constructor(
    private readonly createUser: CreateUserHandler,
    private readonly verifyCredentials: VerifyCredentialsHandler,
    private readonly getUser: GetUserHandler,
    private readonly signInService: SignInService,
  ) {}

  @Public()
  @Implement(contract.auth.signUp)
  @Throttle({ default: { limit: 5, ttl: minutes(30) } })
  signUp() {
    return implement(contract.auth.signUp).handler(async ({ input, errors }) => {
      const result = await this.createUser.execute(input);

      if (!result.isOk) {
        switch (result.error.code) {
          case "EMAIL_ALREADY_EXISTS":
            throw errors.EMAIL_ALREADY_EXISTS();
          default:
            assertNever(result.error.code);
        }
      }

      await this.startSession(result.value.id);
    });
  }

  @Public()
  @Implement(contract.auth.signIn)
  @Throttle({ default: { limit: 5, ttl: minutes(30) } })
  signIn() {
    return implement(contract.auth.signIn).handler(async ({ input, errors }) => {
      const result = await this.verifyCredentials.execute(input);

      if (!result.isOk) {
        switch (result.error.code) {
          case "INVALID_CREDENTIALS":
            throw errors.INVALID_CREDENTIALS();
          default:
            assertNever(result.error.code);
        }
      }

      await this.startSession(result.value);
    });
  }

  @Public()
  @Implement(contract.auth.signOut)
  signOut() {
    return implement(contract.auth.signOut).handler(async () => {
      const isSignedOut = await this.signInService.signOut();
      if (!isSignedOut) throw new ORPCError("UNAUTHORIZED");
    });
  }

  @Implement(contract.auth.me)
  me(@CurrentUser() actor: Actor) {
    return implement(contract.auth.me).handler(async () => {
      const result = await this.getUser.execute({ userId: actor.id });

      if (!result.isOk) {
        switch (result.error.code) {
          case "USER_NOT_FOUND":
            throw new ORPCError("NOT_FOUND");
          default:
            assertNever(result.error.code);
        }
      }

      return result.value;
    });
  }

  private async startSession(userId: UserId) {
    try {
      await this.signInService.signIn(userId, { method: "password" });
    } catch (error) {
      if (error instanceof ForbiddenException) throw new ORPCError("FORBIDDEN");
      throw error;
    }
  }
}
