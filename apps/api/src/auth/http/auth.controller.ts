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
import { unwrap } from "@job-manager/common";
import { SignInDto, SignUpDto } from "@job-manager/contracts";
import { CreateUserCommand, VerifyCredentialsCommand } from "@job-manager/user";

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
    const result = await this.createUser.execute(dto);
    const userId = unwrap(result);
    await this.signInService.signIn(userId, { method: "password" });
  }

  @Post("sign-in")
  @Throttle({ default: { limit: 5, ttl: minutes(30) } })
  @HttpCode(HttpStatus.NO_CONTENT)
  async signIn(@Body({ schema: SignInDto }) dto: SignInDto): Promise<void> {
    const result = await this.verifyCredentials.execute(dto);
    const userId = unwrap(result);
    await this.signInService.signIn(userId, { method: "password" });
  }

  @Post("sign-out")
  @HttpCode(HttpStatus.NO_CONTENT)
  async signOut(): Promise<void> {
    const isSignedOut = await this.signInService.signOut();
    if (!isSignedOut) throw new UnauthorizedException();
  }
}
