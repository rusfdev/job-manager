import { Module } from "@nestjs/common";
import { UsersModule } from "@job-manager/users";
import { AuthModule } from "./auth.module.js";
import { AuthController } from "./presentation/api/auth.controller.js";

@Module({
  imports: [AuthModule, UsersModule],
  controllers: [AuthController],
})
export class AuthApiModule {}
