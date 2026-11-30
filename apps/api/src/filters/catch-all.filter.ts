import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
} from "@nestjs/common";
import { HttpAdapterHost } from "@nestjs/core";
import { DomainError, DomainErrorKind, Logger } from "@job-manager/common";
import type { ApiErrorDto } from "@job-manager/contracts";

const HTTP_STATUS_BY_DOMAIN_ERROR_KIND: Record<DomainErrorKind, HttpStatus> = {
  [DomainErrorKind.VALIDATION]: HttpStatus.BAD_REQUEST,
  [DomainErrorKind.UNAUTHENTICATED]: HttpStatus.UNAUTHORIZED,
  [DomainErrorKind.FORBIDDEN]: HttpStatus.FORBIDDEN,
  [DomainErrorKind.NOT_FOUND]: HttpStatus.NOT_FOUND,
  [DomainErrorKind.CONFLICT]: HttpStatus.CONFLICT,
};

@Catch()
export class CatchAllFilter implements ExceptionFilter {
  constructor(
    private readonly httpAdapterHost: HttpAdapterHost,
    private readonly logger: Logger,
  ) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const { httpAdapter } = this.httpAdapterHost;
    const ctx = host.switchToHttp();
    const response = this.toApiError(exception);

    httpAdapter.reply(ctx.getResponse(), response, response.statusCode);
  }

  private toApiError(exception: unknown): ApiErrorDto {
    if (exception instanceof DomainError) return this.fromDomainError(exception);
    if (exception instanceof HttpException) return this.fromHttpException(exception);

    this.logger.error(exception);

    return {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      message: "Internal server error",
    };
  }

  private fromDomainError(error: DomainError): ApiErrorDto {
    return {
      statusCode: HTTP_STATUS_BY_DOMAIN_ERROR_KIND[error.kind],
      errorCode: error.code,
      message: error.message,
    };
  }

  private fromHttpException(exception: HttpException): ApiErrorDto {
    return {
      statusCode: exception.getStatus(),
      errorCode: exception.errorCode,
      message: exception.message,
    };
  }
}
