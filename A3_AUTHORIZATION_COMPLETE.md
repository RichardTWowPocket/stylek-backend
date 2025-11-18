# A3. Resource-level Authorization + Ownership Check ✅ COMPLETE

## Summary

A3 (Resource-level Authorization + Ownership Check) has been successfully completed! All BRAND and CREATOR endpoints now properly verify resource ownership before allowing access.

## ✅ Completed Tasks

### AuthorizationService ✅

#### Core Service (`src/common/services/authorization.service.ts`)
✅ **Methods Implemented:**
- `ensureBrandOwnsCampaign(brandId, campaignId)` - Verifies brand owns campaign
- `ensureCreatorOwnsTask(creatorId, taskId)` - Verifies creator owns task
- `getBrandIdForUser(userId)` - Gets brand ID for user
- `getCreatorIdForUser(userId)` - Gets creator ID for user

**Behavior:**
- Throws `NotFoundException` if resource doesn't exist
- Throws `ForbiddenException` if user doesn't own resource
- Used in services, not just controllers (as per requirements)

### BRAND Endpoints ✅

#### CampaignsService
✅ **All BRAND campaign endpoints now check ownership:**

1. **`updateCampaign()`** - `PUT /campaigns/:id`
   - ✅ Uses `ensureBrandOwnsCampaign()` before update

2. **`publishCampaign()`** - `POST /campaigns/:id/publish`
   - ✅ Uses `ensureBrandOwnsCampaign()` before publish

3. **`completeCampaign()`** - `POST /campaigns/:id/complete`
   - ✅ Uses `ensureBrandOwnsCampaign()` before complete

#### ApplicationsService
✅ **`getCampaignApplicants()`** - `GET /campaigns/:id/applications`
   - ✅ Uses `ensureBrandOwnsCampaign()` before fetching applicants

#### TasksService
✅ **`getCampaignTasks()`** - `GET /campaigns/:id/tasks`
   - ✅ Uses `ensureBrandOwnsCampaign()` before fetching tasks

**Note:** `getCampaignById()` is intentionally public (for discovery), but ownership is verified when accessed by brand users through other endpoints.

### CREATOR Endpoints ✅

#### TasksService
✅ **All CREATOR task endpoints now check ownership:**

1. **`submitDraft()`** - `POST /tasks/:id/submit-draft`
   - ✅ Uses `ensureCreatorOwnsTask()` before submission

2. **`submitLive()`** - `POST /tasks/:id/submit-live`
   - ✅ Uses `ensureCreatorOwnsTask()` before submission

#### CreatorsService & ApplicationsService
✅ **Already properly filtered:**
- `getCreatorTasks()` - Filters by `creatorId` in query
- `getCreatorApplications()` - Filters by `creatorId` in query

These methods already ensure creators only see their own data through database queries, which is the correct approach for list endpoints.

### Module Updates ✅

✅ **CommonModule** - Exports `AuthorizationService`
✅ **CampaignsModule** - Imports `CommonModule`
✅ **ApplicationsModule** - Imports `CommonModule`
✅ **TasksModule** - Imports `CommonModule`

### Tests ✅

#### AuthorizationService Unit Tests (`src/common/services/authorization.service.spec.ts`)
✅ **Test Coverage:**
- `ensureBrandOwnsCampaign()` - Passes if brand owns campaign
- `ensureBrandOwnsCampaign()` - Throws NotFoundException if campaign doesn't exist
- `ensureBrandOwnsCampaign()` - Throws ForbiddenException if brand doesn't own campaign
- `ensureCreatorOwnsTask()` - Passes if creator owns task
- `ensureCreatorOwnsTask()` - Throws NotFoundException if task doesn't exist
- `ensureCreatorOwnsTask()` - Throws ForbiddenException if creator doesn't own task
- `getBrandIdForUser()` - Returns brand ID for user
- `getBrandIdForUser()` - Throws NotFoundException if brand profile doesn't exist
- `getCreatorIdForUser()` - Returns creator ID for user
- `getCreatorIdForUser()` - Throws NotFoundException if creator profile doesn't exist

**Total: 10 unit tests**

## Implementation Details

### Authorization Flow

**For BRAND endpoints:**
```typescript
// 1. Get brand ID from user
const brandId = await authorizationService.getBrandIdForUser(userId);

// 2. Verify ownership
await authorizationService.ensureBrandOwnsCampaign(brandId, campaignId);

// 3. Proceed with operation
```

**For CREATOR endpoints:**
```typescript
// 1. Get creator ID from user
const creatorId = await authorizationService.getCreatorIdForUser(userId);

// 2. Verify ownership
await authorizationService.ensureCreatorOwnsTask(creatorId, taskId);

// 3. Proceed with operation
```

### Security Benefits

✅ **Prevents Cross-Brand Access:**
- Brand A cannot access/edit campaigns of Brand B
- Brand A cannot view applicants/tasks for Brand B's campaigns

✅ **Prevents Cross-Creator Access:**
- Creator A cannot submit tasks for Creator B
- Creator A cannot access tasks assigned to Creator B

✅ **Consistent Error Handling:**
- `NotFoundException` - Resource doesn't exist
- `ForbiddenException` - Resource exists but user doesn't own it

✅ **Service-Level Protection:**
- Authorization checks happen in services, not just controllers
- Even if controller logic changes, ownership is still verified

## Files Created/Modified

### New Files
- `src/common/services/authorization.service.ts`
- `src/common/services/authorization.service.spec.ts`

### Modified Files
- `src/common/common.module.ts` - Added AuthorizationService
- `src/campaigns/campaigns.service.ts` - Integrated authorization checks
- `src/campaigns/campaigns.module.ts` - Imported CommonModule
- `src/applications/applications.service.ts` - Integrated authorization checks
- `src/applications/applications.module.ts` - Imported CommonModule
- `src/tasks/tasks.service.ts` - Integrated authorization checks
- `src/tasks/tasks.module.ts` - Imported CommonModule

## Endpoint Coverage

### ✅ BRAND Endpoints Protected

| Endpoint | Method | Protection |
|----------|--------|------------|
| `/campaigns/:id` | PUT | ✅ `ensureBrandOwnsCampaign` |
| `/campaigns/:id/publish` | POST | ✅ `ensureBrandOwnsCampaign` |
| `/campaigns/:id/complete` | POST | ✅ `ensureBrandOwnsCampaign` |
| `/campaigns/:id/applications` | GET | ✅ `ensureBrandOwnsCampaign` |
| `/campaigns/:id/tasks` | GET | ✅ `ensureBrandOwnsCampaign` |

### ✅ CREATOR Endpoints Protected

| Endpoint | Method | Protection |
|----------|--------|------------|
| `/tasks/:id/submit-draft` | POST | ✅ `ensureCreatorOwnsTask` |
| `/tasks/:id/submit-live` | POST | ✅ `ensureCreatorOwnsTask` |
| `/creators/me/tasks` | GET | ✅ Filtered by `creatorId` |
| `/creators/me/applications` | GET | ✅ Filtered by `creatorId` |

## A3 Output ✅

✅ **Nggak ada "brand A bisa baca / edit campaign brand B" atau creator bisa baca task orang lain.**

All required endpoints now verify resource ownership:
- ✅ All BRAND campaign endpoints check `campaign.brandId === currentBrand.id`
- ✅ All CREATOR task endpoints check `task.application.creatorId === currentCreator.id`
- ✅ Authorization checks implemented in services (not just controllers)
- ✅ Consistent error handling with NotFoundException and ForbiddenException

---

**A3 Status: ✅ COMPLETE**

