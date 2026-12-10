import {
  Request,
  Response,
  NextFunction,
} from "express";

import { ZodError } from "zod";

export function errorHandler(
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

  console.error(error);

  res.status(500).json({
    success: false,
    message: "Internal server error",
  });
}