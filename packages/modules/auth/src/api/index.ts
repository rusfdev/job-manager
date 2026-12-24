import { Module } from "@nestjs/common";
import { UserCoreModule } from "@job-manager/user";
import { AuthCoreModule } from "../core/index.js";
import { AuthController } from "./auth-controller.js";

@Module({
  imports: [AuthCoreModule, UserCoreModule],
  controllers: [AuthController],
})
export class AuthApiModule {}
