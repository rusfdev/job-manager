import { Module } from "@nestjs/common";
import { AuthCoreModule } from "../core/index.js";
import { AuthController } from "./auth-controller.js";

@Module({
  imports: [AuthCoreModule],
  controllers: [AuthController],
})
export class AuthApiModule {}
