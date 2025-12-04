import { registerAs } from '@nestjs/config';
import * as fs from 'fs';

export default registerAs('jwt', () => {
  // Support reading from Docker secrets file or environment variable
  let secret = process.env.JWT_SECRET;
  if (process.env.JWT_SECRET_FILE) {
    try {
      secret = fs.readFileSync(process.env.JWT_SECRET_FILE, 'utf8').trim();
    } catch (error) {
      console.warn('Failed to read JWT_SECRET_FILE, falling back to JWT_SECRET env var');
    }
  }
  
  return {
    secret: secret || 'your-super-secret-jwt-key-change-in-production',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  };
});


