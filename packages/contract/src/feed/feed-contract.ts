import { route } from "../common/route.js";
import {
  CollectFeedInput,
  CreateFeedInput,
  DeleteFeedInput,
  Feed,
  FeedList,
  GetFeedInput,
  GetFeedListInput,
  UpdateFeedInput,
} from "./feed.js";

export const feed = {
  list: route({ method: "GET", path: "/feeds" })
    .input(GetFeedListInput.optional())
    .output(FeedList),

  get: route({ method: "GET", path: "/feeds/{id}" }).input(GetFeedInput).output(Feed),

  create: route({ method: "POST", path: "/feeds", successStatus: 201 })
    .errors({
      UNKNOWN_SOURCE: {},
      INVALID_SOURCE_SETTINGS: {},
    })
    .input(CreateFeedInput)
    .output(Feed),

  update: route({ method: "PATCH", path: "/feeds/{id}" })
    .errors({
      INVALID_SOURCE_SETTINGS: {},
    })
    .input(UpdateFeedInput)
    .output(Feed),

  delete: route({ method: "DELETE", path: "/feeds/{id}", successStatus: 204 }).input(
    DeleteFeedInput,
  ),

  collect: route({ method: "POST", path: "/feeds/{id}/collect", successStatus: 202 }).input(
    CollectFeedInput,
  ),
};
