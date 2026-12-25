import { v7 } from "uuid";
import { z } from "zod";

export const defineId = <T extends string>() => z.uuidv7().brand<T, "inout">();

export const generateId = <T extends string>() => v7() as T;
