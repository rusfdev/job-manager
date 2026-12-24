import { Module } from "@nestjs/common";
import { UserCoreModule } from "../core/index.js";
import { UserController } from "./user-controller.js";

@Module({
  imports: [UserCoreModule],
  controllers: [UserController],
})
export class UserApiModule {}
