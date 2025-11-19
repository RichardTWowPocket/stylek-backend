# Environment Variables Setup

## Required Variables

### Database
```env
DATABASE_URL="postgresql://user:password@localhost:5432/stylek_db?schema=public"
```

### Application
```env
PORT=4000
NODE_ENV=development
FRONTEND_URL=http://localhost:3000
```

### JWT
```env
JWT_SECRET=your-super-secret-jwt-key-minimum-32-characters-long
JWT_EXPIRES_IN=7d
```

### Google OAuth (Required for Google login)
```env
GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-google-client-secret
```

## Optional Variables

### Email (SMTP)
```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
```

### File Upload
```env
UPLOAD_MAX_SIZE=5242880
UPLOAD_DEST=./uploads
```

### Redis (for caching)
```env
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
CACHE_TTL=60
```

## Google OAuth Setup Instructions

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable Google+ API
4. Go to "Credentials" → "Create Credentials" → "OAuth client ID"
5. Choose "Web application"
6. Add Authorized redirect URIs:
   - For development: `http://localhost:3000/api/auth/callback/google`
   - For production: `https://yourdomain.com/api/auth/callback/google`
7. Copy the Client ID and Client Secret to your `.env` file

## Important Notes

- `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are **required** if you want to use Google OAuth login
- The redirect URI in Google Cloud Console must match exactly with your frontend NextAuth callback URL
- `JWT_SECRET` must be at least 32 characters long
- `FRONTEND_URL` should match your frontend application URL for CORS configuration

