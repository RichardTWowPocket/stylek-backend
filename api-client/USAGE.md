# @stylek/api-client Usage Guide

## Quick Start

### 1. Generate Types

First, ensure the OpenAPI spec is generated and types are created:

```bash
# From backend root
npm run openapi:generate  # Generate OpenAPI spec
npm run openapi:types     # Generate TypeScript types
```

### 2. Install in Frontend

If using as a local package:

```bash
# In your frontend project
npm install ../backend/api-client
# or
yarn add ../backend/api-client
```

### 3. Use Types

```typescript
import { paths, components } from '@stylek/api-client';

// Schema types
type Campaign = components['schemas']['Campaign'];
type User = components['schemas']['User'];
type Brand = components['schemas']['Brand'];
type Creator = components['schemas']['Creator'];

// Request types
type CreateCampaignRequest = paths['/api/campaigns']['post']['requestBody']['content']['application/json'];
type UpdateCampaignRequest = paths['/api/campaigns/{id}']['put']['requestBody']['content']['application/json'];

// Response types
type GetCampaignsResponse = paths['/api/campaigns']['get']['responses']['200']['content']['application/json'];
type GetCampaignResponse = paths['/api/campaigns/{id}']['get']['responses']['200']['content']['application/json'];
```

## Examples

### Type-Safe API Client with Axios

```typescript
import axios from 'axios';
import { paths, components } from '@stylek/api-client';

type Campaign = components['schemas']['Campaign'];
type CreateCampaignDto = paths['/api/campaigns']['post']['requestBody']['content']['application/json'];
type GetCampaignsResponse = paths['/api/campaigns']['get']['responses']['200']['content']['application/json'];

class ApiClient {
  private baseURL = 'http://localhost:4000/api';
  private token: string | null = null;

  setToken(token: string) {
    this.token = token;
  }

  async getCampaigns(): Promise<GetCampaignsResponse> {
    const response = await axios.get<GetCampaignsResponse>(
      `${this.baseURL}/campaigns`,
      {
        headers: this.getHeaders(),
      }
    );
    return response.data;
  }

  async createCampaign(data: CreateCampaignDto): Promise<Campaign> {
    const response = await axios.post<Campaign>(
      `${this.baseURL}/campaigns`,
      data,
      {
        headers: this.getHeaders(),
      }
    );
    return response.data;
  }

  private getHeaders() {
    return {
      'Content-Type': 'application/json',
      ...(this.token && { Authorization: `Bearer ${this.token}` }),
    };
  }
}

export const apiClient = new ApiClient();
```

### Using with React Query

```typescript
import { useQuery, useMutation } from '@tanstack/react-query';
import { paths, components } from '@stylek/api-client';
import axios from 'axios';

type Campaign = components['schemas']['Campaign'];
type CreateCampaignDto = paths['/api/campaigns']['post']['requestBody']['content']['application/json'];

function useCampaigns() {
  return useQuery({
    queryKey: ['campaigns'],
    queryFn: async () => {
      const response = await axios.get<Campaign[]>(
        'http://localhost:4000/api/campaigns'
      );
      return response.data;
    },
  });
}

function useCreateCampaign() {
  return useMutation({
    mutationFn: async (data: CreateCampaignDto) => {
      const response = await axios.post<Campaign>(
        'http://localhost:4000/api/campaigns',
        data,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      return response.data;
    },
  });
}
```

### Type-Safe Form Handling

```typescript
import { paths } from '@stylek/api-client';
import { useForm } from 'react-hook-form';

type CreateCampaignDto = paths['/api/campaigns']['post']['requestBody']['content']['application/json'];

function CreateCampaignForm() {
  const { register, handleSubmit } = useForm<CreateCampaignDto>();

  const onSubmit = async (data: CreateCampaignDto) => {
    // data is fully typed!
    await apiClient.createCampaign(data);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      {/* Form fields */}
    </form>
  );
}
```

## Available Types

### Components (Schemas)

All DTOs and models are available under `components['schemas']`:

- `Campaign`
- `User`
- `Brand`
- `Creator`
- `CampaignApplication`
- `CreatorTask`
- `BrandWalletTransaction`
- `CreatorWalletTransaction`
- `Notification`
- And more...

### Paths (Endpoints)

All API endpoints are available under `paths`:

- `paths['/api/campaigns']` - Campaign endpoints
- `paths['/api/auth']` - Authentication endpoints
- `paths['/api/brands']` - Brand endpoints
- `paths['/api/creators']` - Creator endpoints
- And more...

## Regenerating Types

When the backend API changes:

1. Pull latest backend changes
2. Run `npm run openapi:generate` in backend
3. Run `npm run openapi:types` in backend
4. Types are automatically updated

## Tips

1. **Use TypeScript strict mode** for best type safety
2. **Import only what you need** to keep bundle size small
3. **Use type aliases** for commonly used types
4. **Leverage IDE autocomplete** for discovering available types
5. **Check OpenAPI spec** at `/api/docs` for API documentation






