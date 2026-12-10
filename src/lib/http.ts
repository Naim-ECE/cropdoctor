import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { ConfigError } from "./env";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public code?: string,
  ) {
    super(message);
  }
}

export function json<T>(data: T, init?: ResponseInit): NextResponse {
  return NextResponse.json(data, init);
}

type Handler<A extends unknown[]> = (...args: A) => Promise<Response>;

/** Wraps a route handler so every failure becomes a clean JSON error (no stack traces). */
export function handle<A extends unknown[]>(fn: Handler<A>): Handler<A> {
  return async (...args: A) => {
    try {
      return await fn(...args);
    } catch (err) {
      if (err instanceof ApiError) return NextResponse.json({ error: { message: err.message, code: err.code } }, { status: err.status });
      if (err instanceof ZodError) return NextResponse.json({ error: { message: "Invalid request", details: err.flatten() } }, { status: 400 });
      if (err instanceof ConfigError) {
        console.error(err.message);
        return NextResponse.json({ error: { message: "This feature is not available right now.", code: "NOT_CONFIGURED" } }, { status: 503 });
      }
      console.error("Unhandled error", err);
      return NextResponse.json({ error: { message: "Something went wrong. Please try again." } }, { status: 500 });
    }
  };
}
