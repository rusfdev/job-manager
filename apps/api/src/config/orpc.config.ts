import { SmartCoercionHandlerPlugin } from "@orpc/json-schema";
import { ORPCModule } from "@orpc/nest";
import { onError, toORPCError } from "@orpc/server";
import { RequestLimitHandlerPlugin } from "@orpc/server/plugins";
import { ZodToJsonSchemaConverter } from "@orpc/zod";
import { Logger } from "@job-manager/common";

const MAX_BODY_SIZE = 100 * 1024;

export const orpcModule = ORPCModule.forRootAsync({
  inject: [Logger],
  useFactory: (logger: Logger) => ({
    plugins: [
      new RequestLimitHandlerPlugin({ maxBodySize: MAX_BODY_SIZE }),
      new SmartCoercionHandlerPlugin({ converters: [new ZodToJsonSchemaConverter()] }),
    ],
    interceptors: [
      onError((error) => {
        if (toORPCError(error).code === "INTERNAL_SERVER_ERROR") logger.error(error);
      }),
    ],
  }),
});
