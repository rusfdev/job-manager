import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
} from "@nestjs/common";
import { HttpAdapterHost } from "@nestjs/core";
import { Logger } from "@job-manager/common";

type ApiError = {
  statusCode: number;
  errorCode?: string | undefined;
  message: string;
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

  private toApiError(exception: unknown): ApiError {
    if (exception instanceof HttpException) {
      return this.fromHttpException(exception);
    }

    this.logger.error(exception);

    return {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      message: "Internal server error",
    };
  }

  private fromHttpException(exception: HttpException): ApiError {
    return {
      statusCode: exception.getStatus(),
      errorCode: exception.errorCode,
      message: exception.message,
    };
  }
}
