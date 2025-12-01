# @stylek/api-client

TypeScript API client types for StyleK Indonesia Backend API.

## Installation

```bash
npm install @stylek/api-client
# or
yarn add @stylek/api-client
# or
pnpm add @stylek/api-client
```

## Usage

### Import Types

```typescript
import { paths, components } from '@stylek/api-client';

// Use schema types
type Campaign = components['schemas']['Campaign'];
type User = components['schemas']['User'];
type Brand = components['schemas']['Brand'];
type Creator = components['schemas']['Creator'];

// Use request/response types
type CreateCampaignRequest = paths['/api/campaigns']['post']['requestBody']['content']['application/json'];
type GetCampaignsResponse = paths['/api/campaigns']['get']['responses']['200']['content']['application/json'];
```

### Example: Type-Safe API Calls

```typescript
import { paths, components } from '@stylek/api-client';
import axios from 'axios';

type Campaign = components['schemas']['Campaign'];
type CreateCampaignDto = paths['/api/campaigns']['post']['requestBody']['content']['application/json'];

async function createCampaign(data: CreateCampaignDto): Promise<Campaign> {
  const response = await axios.post<Campaign>('/api/campaigns', data, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  return response.data;
}
```

## Generation

Types are automatically generated from the OpenAPI specification (`openapi.json`) in the backend repository.

To regenerate types:

```bash
cd api-client
npm run generate
```

## Source of Truth

The backend (`backend/`) is the source of truth for the API schema. Types are generated from the OpenAPI spec exported by the NestJS backend.

## Versioning

This package follows the backend API version. When the backend API changes, regenerate the types and update the package version accordingly.






