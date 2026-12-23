import { Request } from "express";
import { ProtectedUser } from "./types";

/** Our routes use only named segments, so every route parameter is a single string. */
export type AppRequest = Request<Record<string, string>>;

export interface ProtectedRequest extends AppRequest {
  user?: ProtectedUser;
}
