import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UnauthorizedException,
} from "@nestjs/common";
import { Public, SignInService } from "@nestjs/authentication";
import { minutes, Throttle } from "@nestjs/throttler";
import { unwrap } from "@job-manager/lib";
import { SignInDto, SignUpDto } from "@job-manager/contracts/auth";
import { CreateUserCommand, VerifyCredentialsCommand } from "@job-manager/users";

@Public()
@Controller("auth")
export class AuthController {
  constructor(
    private readonly createUser: CreateUserCommand,
    private readonly verifyCredentials: VerifyCredentialsCommand,
    private readonly signInService: SignInService,
  ) {}

  @Post("sign-up")
  @Throttle({ default: { limit: 5, ttl: minutes(30) } })
  @HttpCode(HttpStatus.NO_CONTENT)
  async signUp(@Body({ schema: SignUpDto }) dto: SignUpDto): Promise<void> {
    const userId = await this.createUser.execute(dto);
    await this.signInService.signIn(unwrap(userId), { method: "password" });
  }

  @Post("sign-in")
  @Throttle({ default: { limit: 5, ttl: minutes(30) } })
  @HttpCode(HttpStatus.NO_CONTENT)
  async signIn(@Body({ schema: SignInDto }) dto: SignInDto): Promise<void> {
    const userId = await this.verifyCredentials.execute(dto);
    await this.signInService.signIn(unwrap(userId), { method: "password" });
  }

  @Post("sign-out")
  @HttpCode(HttpStatus.NO_CONTENT)
  async signOut(): Promise<void> {
    const isSignedOut = await this.signInService.signOut();
    if (!isSignedOut) throw new UnauthorizedException();
  }
}
