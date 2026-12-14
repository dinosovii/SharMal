import { Request } from "express";
import prisma from "../config/prisma";
import { isLocalDemoMode } from "./local-demo.service";

export type EventType =
  | "LOGIN_OK"
  | "LOGIN_FAILED"
  | "LOGIN_BLOCKED"
  | "SIGNUP"
  | "ADMIN_DENIED"
  | "SERVER_ERROR";

// Logging must never break the request that triggered it.
export async function logEvent(type: EventType, req: Request, detail: string) {
  if (isLocalDemoMode()) return;
  try {
    await prisma.event.create({ data: { type, detail: detail.slice(0, 300), ip: req.ip } });
  } catch (error) {
    console.error("Could not record event", type, error);
  }
}
