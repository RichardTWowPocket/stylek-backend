# Redis Deployment Options

## Current Implementation

The backend currently uses **in-memory caching** by default, which works without Redis. Redis is **optional** and can be enabled via environment variables.

## Deployment Options

### Option 1: Separate Redis Service (Recommended for Production) ✅

**Best for:** Production environments, scalability, persistence

**Setup:**
- Deploy Redis as a separate service/container
- Use managed Redis services (AWS ElastiCache, Redis Cloud, Upstash, etc.)
- Backend connects to Redis via `REDIS_HOST` and `REDIS_PORT`

**Pros:**
- ✅ Scalable (multiple backend instances can share same Redis)
- ✅ Persistent (survives backend restarts)
- ✅ Better performance (dedicated Redis instance)
- ✅ Can use managed services (no maintenance)

**Cons:**
- ❌ Additional infrastructure to manage
- ❌ Additional cost

**Example Environment Variables:**
```env
REDIS_HOST=your-redis-host.com
REDIS_PORT=6379
REDIS_PASSWORD=your-password
```

### Option 2: Docker Compose (Development/Staging)

**Best for:** Local development, staging environments

**Setup:**
- Add Redis service to `docker-compose.yml`
- Backend and Redis run in same Docker network
- Backend connects via service name

**Example `docker-compose.yml` addition:**
```yaml
services:
  db:
    # ... existing PostgreSQL config

  redis:
    image: redis:7-alpine
    restart: always
    ports:
      - "6379:6379"
    command: redis-server --requirepass ${REDIS_PASSWORD:-redis_password}
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 5s
      timeout: 3s
      retries: 5
```

**Environment Variables:**
```env
REDIS_HOST=redis  # Docker service name
REDIS_PORT=6379
REDIS_PASSWORD=redis_password
```

### Option 3: In-Memory Cache (Current Default)

**Best for:** Development, small deployments, testing

**Setup:**
- No Redis needed
- Cache stored in backend process memory
- Lost on backend restart

**Pros:**
- ✅ No additional infrastructure
- ✅ Simple setup
- ✅ Good for development

**Cons:**
- ❌ Not scalable (each backend instance has separate cache)
- ❌ Cache lost on restart
- ❌ Not suitable for production with multiple instances

**Current Behavior:**
- If `REDIS_HOST` is not set, uses in-memory cache
- Works out of the box without Redis

## Recommended Approach

### Development
- Use **in-memory cache** (current default)
- No Redis needed

### Staging/Production
- Use **separate Redis service** (managed or self-hosted)
- Configure via environment variables

## Migration Path

### Step 1: Development (Current)
```env
# No Redis config = uses in-memory cache
```

### Step 2: Add Redis to Docker Compose (Optional)
```yaml
# Add Redis service to docker-compose.yml
redis:
  image: redis:7-alpine
  # ...
```

### Step 3: Production
```env
# Use managed Redis service
REDIS_HOST=your-redis-instance.redis.cache.amazonaws.com
REDIS_PORT=6379
REDIS_PASSWORD=your-secure-password
```

## Managed Redis Services

### AWS ElastiCache
- Fully managed Redis
- High availability
- Auto-scaling

### Redis Cloud (Redis Labs)
- Managed Redis
- Free tier available
- Global distribution

### Upstash
- Serverless Redis
- Pay-per-use
- Good for serverless backends

### Railway/Render
- Managed Redis addon
- Easy integration
- Good for small-medium apps

## Code Changes Needed

**None!** The backend already supports Redis. Just set environment variables:

```env
REDIS_HOST=your-redis-host
REDIS_PORT=6379
REDIS_PASSWORD=your-password
```

The code automatically detects Redis configuration and uses it, otherwise falls back to in-memory cache.

## Summary

- **Development:** No Redis needed (in-memory cache)
- **Staging/Production:** Deploy Redis separately (recommended)
- **Code:** Already supports both modes, no changes needed
- **Migration:** Just set environment variables when ready

