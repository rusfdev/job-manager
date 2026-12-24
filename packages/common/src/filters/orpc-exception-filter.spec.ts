import {
  type ArgumentsHost,
  HttpException,
  HttpStatus,
  UnauthorizedException,
} from "@nestjs/common";
import { HttpAdapterHost } from "@nestjs/core";
import { Test } from "@nestjs/testing";
import { ORPCHttpException } from "@orpc/nest";
import { describe, expect, it, vi } from "vitest";
import { Logger } from "../logger/index.js";
import { OrpcExceptionFilter } from "./orpc-exception-filter.js";

const RESPONSE = {};
const HOST = { switchToHttp: () => ({ getResponse: () => RESPONSE }) } as ArgumentsHost;

async function setup() {
  const reply = vi.fn();
  const logger = { error: vi.fn() };
  const module = await Test.createTestingModule({
    providers: [
      OrpcExceptionFilter,
      { provide: HttpAdapterHost, useValue: { httpAdapter: { reply } } },
      { provide: Logger, useValue: logger },
    ],
  }).compile();
  const filter = module.get(OrpcExceptionFilter);
  return { handle: filter.catch.bind(filter), reply, logger };
}

describe("OrpcExceptionFilter", () => {
  it("replies with the body and the status of an encoded route error unchanged", async () => {
    const { handle, reply, logger } = await setup();
    const body = { defined: true, code: "UNKNOWN_SOURCE", message: "Unknown source" };

    handle(new ORPCHttpException(body, HttpStatus.BAD_REQUEST), HOST);

    expect(reply).toHaveBeenCalledExactlyOnceWith(RESPONSE, body, HttpStatus.BAD_REQUEST);
    expect(logger.error).not.toHaveBeenCalled();
  });

  it.each([
    { exception: new UnauthorizedException(), code: "UNAUTHORIZED", status: 401 },
    { exception: new HttpException("Slow down", 429), code: "TOO_MANY_REQUESTS", status: 429 },
  ])("replies with $code to a $status exception and does not log it", async (testCase) => {
    const { handle, reply, logger } = await setup();

    handle(testCase.exception, HOST);

    expect(reply).toHaveBeenCalledExactlyOnceWith(
      RESPONSE,
      expect.objectContaining({ defined: false, code: testCase.code }),
      testCase.status,
    );
    expect(logger.error).not.toHaveBeenCalled();
  });

  it("replies with INTERNAL_SERVER_ERROR to any other error and logs it once", async () => {
    const { handle, reply, logger } = await setup();
    const error = new Error("boom");

    handle(error, HOST);

    expect(reply).toHaveBeenCalledExactlyOnceWith(
      RESPONSE,
      expect.objectContaining({ code: "INTERNAL_SERVER_ERROR" }),
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
    expect(JSON.stringify(reply.mock.calls)).not.toContain("boom");
    expect(logger.error).toHaveBeenCalledExactlyOnceWith(error);
  });
});
