import { z } from "zod";

export const defineId = <T extends PropertyKey>() => z.uuid().brand<T, "inout">();
