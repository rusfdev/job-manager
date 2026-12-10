import { z } from "zod";

export const defineId = <T extends string>(name: T) => z.uuid().meta({ id: name }).brand(name);
