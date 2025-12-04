import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

interface RateLimitStore {
  [key: string]: {
    count: number;
    resetTime: number;
  };
}

@Injectable()
export class RateLimitMiddleware implements NestMiddleware {
  private store: RateLimitStore = {};
  private readonly windowMs: number;
  private readonly maxRequests: number;

  constructor() {
    // Configurable via environment variables
    this.windowMs = parseInt(process.env.RATE_LIMIT_WINDOW_MS || '60000', 10); // Default: 1 minute
    this.maxRequests = parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100', 10); // Default: 100 requests
  }

  use(req: Request, res: Response, next: NextFunction) {
    const clientId = this.getClientId(req);
    const now = Date.now();

    // Clean up old entries periodically
    if (Math.random() < 0.01) {
      // 1% chance to clean up on each request
      this.cleanup(now);
    }

    const clientData = this.store[clientId];

    if (!clientData || now > clientData.resetTime) {
      // New client or window expired, reset
      this.store[clientId] = {
        count: 1,
        resetTime: now + this.windowMs,
      };
      this.setRateLimitHeaders(res, this.maxRequests, 1, this.windowMs);
      return next();
    }

    if (clientData.count >= this.maxRequests) {
      // Rate limit exceeded
      const retryAfter = Math.ceil((clientData.resetTime - now) / 1000);
      res.setHeader('Retry-After', retryAfter.toString());
      this.setRateLimitHeaders(res, this.maxRequests, clientData.count, clientData.resetTime - now);
      return res.status(429).json({
        statusCode: 429,
        message: 'Too Many Requests',
        error: 'Rate limit exceeded. Please try again later.',
        retryAfter,
      });
    }

    // Increment count
    clientData.count++;
    this.setRateLimitHeaders(res, this.maxRequests, clientData.count, clientData.resetTime - now);
    next();
  }

  private getClientId(req: Request): string {
    // Use IP address as client identifier
    // Can be enhanced with user ID for authenticated requests
    return (
      (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
      (req.headers['x-real-ip'] as string) ||
      req.ip ||
      req.socket.remoteAddress ||
      'unknown'
    );
  }

  private setRateLimitHeaders(
    res: Response,
    limit: number,
    remaining: number,
    resetIn: number,
  ): void {
    res.setHeader('X-RateLimit-Limit', limit.toString());
    res.setHeader('X-RateLimit-Remaining', Math.max(0, limit - remaining).toString());
    res.setHeader('X-RateLimit-Reset', new Date(Date.now() + resetIn).toISOString());
  }

  private cleanup(now: number): void {
    Object.keys(this.store).forEach((key) => {
      if (this.store[key].resetTime < now) {
        delete this.store[key];
      }
    });
  }
}


