import { z } from "zod";

export const defineIdSchema = <T extends string>(name: T) =>
  z.uuid().meta({ id: name }).brand(name);
