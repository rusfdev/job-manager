import { Controller, UseFilters } from "@nestjs/common";
import { CurrentUser } from "@nestjs/authentication";
import { Implement } from "@orpc/nest";
import { implement, ORPCError } from "@orpc/server";
import { assertNever } from "@job-manager/lib/assert";
import { OrpcExceptionFilter } from "@job-manager/common";
import { type Actor, contract } from "@job-manager/contract";
import { GetUserHandler } from "../core/index.js";

@Controller()
@UseFilters(OrpcExceptionFilter)
export class UserController {
  constructor(private readonly getUser: GetUserHandler) {}

  @Implement(contract.user.me)
  me(@CurrentUser() actor: Actor) {
    return implement(contract.user.me).handler(async () => {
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
}
