import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import {
  AppError,
  ErrorCodes,
  generateRequestId,
} from '@quant/shared';
import { logInfo, logError } from './logger';

export interface ApiContext {
  requestId: string;
  clientIp: string;
  userAgent: string;
}

export async function handleApiRoute<T>(
  req: Request,
  handler: (ctx: ApiContext) => Promise<T | Response>
): Promise<Response> {
  const startTime = Date.now();
  const requestId = req.headers.get('x-request-id') || generateRequestId();
  const clientIp = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1';
  const userAgent = req.headers.get('user-agent') || 'Unknown';

  const ctx: ApiContext = {
    requestId,
    clientIp,
    userAgent,
  };

  try {
    const result = await handler(ctx);

    const durationMs = Date.now() - startTime;
    logInfo('API Request Handled', {
      method: req.method,
      url: req.url,
      requestId,
      durationMs,
      status: 200,
    });

    if (result instanceof Response) {
      result.headers.set('x-request-id', requestId);
      return result;
    }

    return NextResponse.json(
      {
        data: result,
        request_id: requestId,
      },
      {
        status: 200,
        headers: { 'x-request-id': requestId },
      }
    );
  } catch (err) {
    const durationMs = Date.now() - startTime;

    if (err instanceof ZodError) {
      const details: Record<string, string[]> = {};
      for (const issue of err.issues) {
        const path = issue.path.join('.');
        if (!details[path]) details[path] = [];
        details[path].push(issue.message);
      }

      const validationError = new AppError(
        ErrorCodes.VALIDATION_ERROR,
        'Request input validation failed',
        details,
        400
      );

      logError('API Validation Error', {
        method: req.method,
        url: req.url,
        requestId,
        durationMs,
        status: 400,
        details,
      });

      return NextResponse.json(validationError.toResponseJSON(requestId), {
        status: 400,
        headers: { 'x-request-id': requestId },
      });
    }

    if (err instanceof AppError) {
      logError(`API Error [${err.code}]`, {
        method: req.method,
        url: req.url,
        requestId,
        durationMs,
        code: err.code,
        status: err.statusCode,
        message: err.message,
      });

      return NextResponse.json(err.toResponseJSON(requestId), {
        status: err.statusCode,
        headers: { 'x-request-id': requestId },
      });
    }

    // Generic unhandled internal error (safe: never leaks internal stack)
    const errorDetails = err instanceof Error ? { message: err.message } : undefined;
    logError('Unhandled API Exception', {
      method: req.method,
      url: req.url,
      requestId,
      durationMs,
      status: 500,
      error: errorDetails,
    });

    const fallback = new AppError(
      ErrorCodes.INTERNAL_ERROR,
      'An internal server error occurred',
      undefined,
      500
    );

    return NextResponse.json(fallback.toResponseJSON(requestId), {
      status: 500,
      headers: { 'x-request-id': requestId },
    });
  }
}
