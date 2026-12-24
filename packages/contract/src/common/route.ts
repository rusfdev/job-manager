import { oc } from "@orpc/contract";
import { openapi, type OpenAPIMeta } from "@orpc/openapi";

export const route = (meta: OpenAPIMeta) => oc.meta(openapi(meta));
