import { z } from "zod";

export const ApiErrorDtoSchema = z
  .object({
    statusCode: z.number().int(),
    errorCode: z.string().optional(),
    message: z.string(),
  })
  .meta({
    id: "ApiErrorDto",
  });

export type ApiErrorDto = z.infer<typeof ApiErrorDtoSchema>;
