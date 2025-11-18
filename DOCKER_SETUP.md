# Docker Setup for Development

## Prerequisites

- Docker and Docker Compose installed

## Quick Start

### 1. Start PostgreSQL Database

```bash
# Start PostgreSQL container
docker-compose up -d

# Check if database is running
docker-compose ps

# View logs
docker-compose logs -f postgres
```

### 2. Update .env file

After starting the database, update your `.env` file:

```env
DATABASE_URL="postgresql://stylek_user:stylek_password@localhost:5432/stylek_db?schema=public"
```

### 3. Run Prisma Migrations

```bash
# Generate Prisma Client
npm run prisma:generate

# Run migrations
npm run prisma:migrate
```

### 4. (Optional) Open Prisma Studio

```bash
npm run prisma:studio
```

## Database Management

### Stop Database

```bash
docker-compose down
```

### Stop and Remove Data (⚠️ Warning: Deletes all data)

```bash
docker-compose down -v
```

### Access PostgreSQL CLI

```bash
docker-compose exec postgres psql -U stylek_user -d stylek_db
```

### Backup Database

```bash
docker-compose exec postgres pg_dump -U stylek_user stylek_db > backup.sql
```

### Restore Database

```bash
docker-compose exec -T postgres psql -U stylek_user stylek_db < backup.sql
```

## Database Credentials

- **Host:** localhost
- **Port:** 5432
- **Database:** stylek_db
- **Username:** stylek_user
- **Password:** stylek_password

**⚠️ Note:** These are development credentials. Change them in production!

## Troubleshooting

### Port Already in Use

If port 5432 is already in use, modify `docker-compose.yml`:

```yaml
ports:
  - '5433:5432'  # Use port 5433 instead
```

Then update `DATABASE_URL` accordingly.

### Reset Database

```bash
# Stop and remove volumes
docker-compose down -v

# Start fresh
docker-compose up -d

# Run migrations again
npm run prisma:migrate
```


