import { registerAs } from '@nestjs/config';

export default registerAs('throttler', () => ({
  ttl: parseInt(process.env.THROTTLE_TTL || '60', 10), // Time window in seconds (default: 60)
  limit: parseInt(process.env.THROTTLE_LIMIT || '100', 10), // Max requests per window (default: 100)
}));


