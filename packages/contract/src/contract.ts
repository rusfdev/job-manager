import { auth } from "./auth/auth-contract.js";
import { feed } from "./feed/feed-contract.js";
import { source } from "./source/source-contract.js";
import { vacancy } from "./vacancy/vacancy-contract.js";

export const contract = { auth, feed, source, vacancy };
