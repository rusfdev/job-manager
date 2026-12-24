import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
} from "@nestjs/common";
import { HttpAdapterHost } from "@nestjs/core";
import { ORPCHttpException } from "@orpc/nest";
import { COMMON_ERROR_STATUSES, ORPCError } from "@orpc/server";
import { Logger } from "../logger/index.js";

@Catch()
export class OrpcExceptionFilter implements ExceptionFilter {
  constructor(
    private readonly httpAdapterHost: HttpAdapterHost,
    private readonly logger: Logger,
  ) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const { httpAdapter } = this.httpAdapterHost;
    const response = host.switchToHttp().getResponse();

    if (exception instanceof ORPCHttpException) {
      httpAdapter.reply(response, exception.getResponse(), exception.getStatus());
      return;
    }

    const error = this.toORPCError(exception);

    httpAdapter.reply(response, error.toJSON(), COMMON_ERROR_STATUSES[error.code]);
  }

  private toORPCError(
    exception: unknown,
  ): ORPCError<keyof typeof COMMON_ERROR_STATUSES, undefined> {
    const status = exception instanceof HttpException ? exception.getStatus() : undefined;

    if (status === HttpStatus.UNAUTHORIZED) {
      return new ORPCError("UNAUTHORIZED");
    }

    if (status === HttpStatus.TOO_MANY_REQUESTS) {
      return new ORPCError("TOO_MANY_REQUESTS");
    }

    this.logger.error(exception);

    return new ORPCError("INTERNAL_SERVER_ERROR");
  }
}
