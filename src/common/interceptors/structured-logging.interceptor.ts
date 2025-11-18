import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';
import { throwError } from 'rxjs';
import { PinoLogger } from 'nestjs-pino';

@Injectable()
export class StructuredLoggingInterceptor implements NestInterceptor {
  constructor(private readonly logger: PinoLogger) {
    this.logger.setContext(StructuredLoggingInterceptor.name);
  }

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const response = context.switchToHttp().getResponse();
    
    const method = request.method;
    const path = request.url;
    const requestId = (request as any).requestId || 'unknown';
    const user = request.user;
    const userId = user?.id || null;
    const role = user?.role || null;
    const startTime = Date.now();

    // Log request start
    this.logger.info({
      requestId,
      method,
      path,
      userId,
      role,
      event: 'request_start',
    }, `${method} ${path}`);

    return next.handle().pipe(
      tap(() => {
        const duration = Date.now() - startTime;
        const statusCode = response.statusCode;

        // Log request completion
        this.logger.info({
          requestId,
          method,
          path,
          userId,
          role,
          statusCode,
          duration,
          event: 'request_complete',
        }, `${method} ${path} ${statusCode} - ${duration}ms`);
      }),
      catchError((error) => {
        const duration = Date.now() - startTime;
        const statusCode = error.status || 500;

        // Log request error
        this.logger.error({
          requestId,
          method,
          path,
          userId,
          role,
          statusCode,
          duration,
          error: error.message,
          stack: error.stack,
          event: 'request_error',
        }, `${method} ${path} ${statusCode} - ${duration}ms - ${error.message}`);

        return throwError(() => error);
      }),
    );
  }
}

