import { NextFunction, Request, Response } from "express";

/**
 * Global Express error handler.
 * - In production: returns a generic error message to the client; logs full stack server-side.
 * - In development: returns the full error message for easier debugging.
 */
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction
) {
  const isProduction = process.env.NODE_ENV === "production";

  if (err instanceof Error) {
    // Always log the full error server-side
    console.error("[ErrorHandler]", err.message, "\n", err.stack);

    const statusCode = (err as any).statusCode ?? (err as any).status ?? 500;

    // In production, hide internal error details from the client
    res.status(statusCode).json({
      error: isProduction && statusCode >= 500
        ? "An internal server error occurred. Please try again later."
        : err.message,
    });
  } else {
    console.error("[ErrorHandler] Unknown error type:", err);
    res.status(500).json({
      error: isProduction
        ? "An internal server error occurred. Please try again later."
        : String(err),
    });
  }
}
