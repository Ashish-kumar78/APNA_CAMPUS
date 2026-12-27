import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

function redactSecrets(text: string): string {
  return String(text || '')
    .replace(/postgres(ql)?:\/\/[^\s'"]+/gi, '[REDACTED_DB_URL]')
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED_TOKEN]')
    .replace(/(password|secret|token|apikey|api_key)\s*[:=]\s*[^\s,'";]+/gi, '$1=[REDACTED]')
    .slice(0, 500);
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const request = ctx.getRequest<Request>();
    const response = ctx.getResponse<Response>();
    const requestId = (request as any)?.requestId || null;

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message: string | string[] = 'An unexpected error occurred.';
    let errors: any = null;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const res = exception.getResponse();
      if (typeof res === 'string') {
        message = res;
      } else if (typeof res === 'object' && res !== null) {
        message = (res as any).message || message;
        errors = (res as any).errors || null;
      }
    } else if (exception && typeof exception === 'object') {
      const err: any = exception;
      const code = String(err.code || '');
      const raw = String(err.message || '');

      if (code === 'P2002') {
        status = HttpStatus.CONFLICT;
        message = 'A record with this unique value already exists.';
      } else if (code === 'P2025') {
        status = HttpStatus.NOT_FOUND;
        message = 'The requested record was not found.';
      } else if (code === 'P2003') {
        status = HttpStatus.BAD_REQUEST;
        message = 'Referenced record does not exist or cannot be linked.';
      } else if (
        code === 'P1001' ||
        code === 'P1002' ||
        code === 'P1017' ||
        raw.includes("Can't reach database server") ||
        raw.includes('Server has closed the connection')
      ) {
        status = HttpStatus.SERVICE_UNAVAILABLE;
        message = 'Database service is temporarily unavailable. Please retry shortly.';
      } else {
        status = HttpStatus.INTERNAL_SERVER_ERROR;
        message = 'Internal server error.';
      }

      this.logger.error(
        JSON.stringify({
          event: 'unhandled_exception',
          requestId,
          method: request?.method,
          path: request?.path,
          status,
          code: code || undefined,
          detail: redactSecrets(raw),
        }),
      );
    }

    response.status(status).json({
      success: false,
      statusCode: status,
      message,
      errors,
      requestId,
      timestamp: new Date().toISOString(),
    });
  }
}
