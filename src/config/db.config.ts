import { registerAs } from '@nestjs/config';
import * as fs from 'fs';

export default registerAs('database', () => {
  let databaseUrl = process.env.DATABASE_URL;
  
  // If DATABASE_URL is provided and already contains a password, use it as-is
  // Check for pattern: postgresql://user:password@host
  const hasPassword = databaseUrl && /^postgresql?:\/\/[^@]*:[^@]+@/.test(databaseUrl);
  
  // Only construct URL from secret file if DATABASE_URL doesn't already have a password
  if (!hasPassword && process.env.DATABASE_PASSWORD_FILE && databaseUrl) {
    try {
      const password = fs.readFileSync(process.env.DATABASE_PASSWORD_FILE, 'utf8').trim();
      // Construct URL: postgresql://user@host -> postgresql://user:password@host
      if (databaseUrl.includes('@')) {
        const [userPart, rest] = databaseUrl.split('@');
        const user = userPart.replace(/^postgresql?:\/\//, '');
        databaseUrl = `postgresql://${user}:${password}@${rest}`;
      }
    } catch (error) {
      console.warn('Failed to read DATABASE_PASSWORD_FILE, using DATABASE_URL as-is', error);
    }
  }
  
  return {
    url: databaseUrl,
  };
});


