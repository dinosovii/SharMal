import {
  Request,
  Response,
  NextFunction,
} from "express";

import { ZodError } from "zod";
import { logEvent } from "../services/event.service";

const redactSensitiveData = (value: string) => value
  .replace(/\bBearer\s+[A-Za-z0-9._~+/-]+=*/gi, "Bearer [redacted]")
  .replace(/\b(?:postgres(?:ql)?|mysql):\/\/[^\s"'<>]+/gi, "[redacted database URL]")
  .replace(/\beyJ[A-Za-z0-9_-]*\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g, "[redacted token]");

function getErrorDetails(error: unknown) {
  const message = redactSensitiveData(error instanceof Error ? error.message : String(error))
    .trim()
    .slice(0, 1000);
  const code = typeof error === "object" && error !== null && "code" in error
    && typeof error.code === "string"
    ? error.code
    : undefined;
  const stack = process.env.NODE_ENV !== "production" && error instanceof Error && error.stack
    ? redactSensitiveData(error.stack)
    : undefined;

  return {
    name: error instanceof Error ? error.name : "UnknownError",
    ...(code && { code }),
    message,
    ...(stack && { stack }),
  };
}

export async function errorHandler(
  error: unknown,
  req: Request,
  res: Response,
  next: NextFunction
) {
  if (error instanceof ZodError) {
    res.status(400).json({
      success: false,
      message: "Invalid request",
      errors: error.issues,
    });
    return;
  }

  res.set("Cache-Control", "no-store");

  // Bad or oversized request bodies are the sender's mistake, not a server error.
  const status = (error as { status?: number }).status;
  if (status && status >= 400 && status < 500) {
    res.status(status).json({ success: false, message: "Invalid request" });
    return;
  }

  const operation = typeof res.locals.errorContext === "string"
    ? res.locals.errorContext
    : "request handling";
  const details = getErrorDetails(error);
  console.error(`API ${req.method} ${req.path} failed during ${operation}`, details);
  await logEvent(
    "SERVER_ERROR",
    req,
    `${req.method} ${req.path} [${operation}]: ${details.message}${details.code ? ` (${details.code})` : ""}`,
  );

  res.status(500).json({
    success: false,
    message: "Internal server error",
  });
}