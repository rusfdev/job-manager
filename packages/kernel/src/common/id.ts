import { z } from "zod";

export const defineId = <Name extends string>(name: Name) =>
  z.uuid().meta({ id: name }).brand(name);
