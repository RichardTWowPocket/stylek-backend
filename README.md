# StyleK Backend API

Backend API for StyleK Indonesia MVP - Influencer Campaign Platform

## Tech Stack

- **Framework**: NestJS
- **Database**: PostgreSQL with Prisma ORM
- **Authentication**: JWT with Passport
- **Validation**: class-validator, class-transformer
- **Documentation**: Swagger/OpenAPI

## Prerequisites

- Node.js (v18 or higher)
- PostgreSQL (v14 or higher)
- npm or yarn

## Installation

```bash
# Install dependencies
npm install

# Setup environment variables
cp .env.example .env
# Edit .env with your database credentials

# Generate Prisma Client
npm run prisma:generate

# Run database migrations
npm run prisma:migrate

# Start development server
npm run start:dev
```

## Project Structure

```
src/
  common/          # Shared guards, decorators, filters, interceptors
  config/          # Configuration files
  prisma/          # Prisma service and module
  auth/            # Authentication module
  users/           # User management
  brands/          # Brand features
  creators/        # Creator/Influencer features
  campaigns/       # Campaign management
  applications/    # Campaign applications
  tasks/           # Content tasks
  wallet/          # Wallet services
  topup/           # Top-up requests
  withdrawals/     # Withdrawal requests
  notifications/   # Notification system
  admin/           # Admin features
```

## API Documentation

Once the server is running, visit:
- Swagger UI: http://localhost:4000/api/docs

## Scripts

- `npm run start:dev` - Start development server with hot reload
- `npm run build` - Build for production
- `npm run start:prod` - Start production server
- `npm run lint` - Run ESLint
- `npm run format` - Format code with Prettier
- `npm run test` - Run unit tests
- `npm run test:e2e` - Run E2E tests
- `npm run prisma:studio` - Open Prisma Studio (database GUI)

## Environment Variables

Copy `.env.example` to `.env` and configure the following required variables:

**Required:**
- `DATABASE_URL` - PostgreSQL connection string
- `JWT_SECRET` - Secret key for JWT tokens (use a strong random string in production)
- `JWT_EXPIRES_IN` - JWT token expiration (default: 7d)
- `PORT` - Server port (default: 4000)
- `NODE_ENV` - Environment (development/production)
- `FRONTEND_URL` - Frontend URL for CORS

**Optional (for future features):**
- Email/SMTP configuration
- File upload configuration
- Redis configuration
- OTP/SMS configuration

See `.env.example` for all available configuration options.

## Development Phases

See `docs/5. BACKEND_DEVELOPMENT_PLAN.MD` for detailed development phases.

**Current Status:**
- ✅ Phase 0.1 - Initial Project Setup (Complete)
- ✅ Phase 0.2 - Core Infrastructure (Complete)
- 🚧 Phase 1.1 - Auth Module (Next)

