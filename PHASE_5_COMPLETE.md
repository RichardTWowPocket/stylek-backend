# Phase 5 – Content Submission & Review ✅ COMPLETE

## Summary

Phase 5 (Content Submission & Review) has been successfully completed! All requirements from the backend development plan have been implemented.

## ✅ Completed Tasks

### Phase 5.1: Submit Draft / Live Content (Creator)

#### 1. `POST /api/tasks/:id/submit-draft` ✅
- Creator submits draft content for review
- Validates:
  - Campaign requires pre-approval (`requirePreApproval = true`)
  - Task status is PENDING or DRAFT_REVISION_REQUESTED
  - Task belongs to creator
- Sets:
  - `draftAssetLink` (URL to cloud storage)
  - `draftCaption` (caption text)
  - Status: PENDING/DRAFT_REVISION_REQUESTED → DRAFT_SUBMITTED
- Protected with JWT + CREATOR role guard

#### 2. `POST /api/tasks/:id/submit-live` ✅
- Creator submits live content
- Two scenarios:
  - **No pre-approval:** PENDING → LIVE_SUBMITTED
  - **With pre-approval:** Only if status is DRAFT_APPROVED → LIVE_SUBMITTED
- Sets:
  - `livePostLink` (URL to social media post)
  - `liveScreenshotLink` (optional, URL to screenshot)
  - Status updated accordingly
- Protected with JWT + CREATOR role guard

### Phase 5.2: Review Draft & Live (Brand)

#### 3. `GET /api/campaigns/:id/tasks` ✅
- Lists all tasks for a campaign (BRAND only)
- Includes:
  - Creator info (name, avatar, platforms)
  - Application info (selected platform)
  - CampaignDeliverable details (guidelines, hashtags, mentions)
  - Review history (reviewedByBrandUser, reviewedAt)
- Verifies campaign ownership
- Protected with JWT + BRAND role guard

#### 4. `POST /api/tasks/:id/review-draft` ✅
- Brand reviews draft content
- Actions:
  - `APPROVE` → Status: DRAFT_SUBMITTED → DRAFT_APPROVED
  - `REQUEST_REVISION` → Status: DRAFT_SUBMITTED → DRAFT_REVISION_REQUESTED
- Sets:
  - `lastReviewNote` (reviewer's note)
  - `reviewedByBrandUserId` (who reviewed)
  - `reviewedAt` (when reviewed)
- Validates:
  - Task status is DRAFT_SUBMITTED
  - Campaign ownership
- Protected with JWT + BRAND role guard

#### 5. `POST /api/tasks/:id/review-live` ✅
- Brand reviews live content
- Actions:
  - `APPROVE` → Status: LIVE_SUBMITTED → LIVE_APPROVED
    - **Note:** Payout trigger will be in Phase 6
  - `REJECT` → Status: LIVE_SUBMITTED → LIVE_REJECTED
  - `REQUEST_REVISION` → Status remains LIVE_SUBMITTED (with note)
- Sets:
  - `lastReviewNote` (reviewer's note)
  - `reviewedByBrandUserId` (who reviewed)
  - `reviewedAt` (when reviewed)
- Validates:
  - Task status is LIVE_SUBMITTED
  - Campaign ownership
- Protected with JWT + BRAND role guard

## Files Created

### Tasks Module
- `src/tasks/dto/submit-draft.dto.ts` - Submit draft DTO
- `src/tasks/dto/submit-live.dto.ts` - Submit live DTO
- `src/tasks/dto/review-draft.dto.ts` - Review draft DTO with action enum
- `src/tasks/dto/review-live.dto.ts` - Review live DTO with action enum
- `src/tasks/tasks.service.ts` - Task business logic
- `src/tasks/tasks.controller.ts` - Task API endpoints
- `src/tasks/tasks.module.ts` - Task module definition

### Modified Files
- `src/campaigns/campaigns.controller.ts` - Added GET /campaigns/:id/tasks endpoint
- `src/campaigns/campaigns.module.ts` - Imported TasksModule
- `src/app.module.ts` - Registered TasksModule

## Implementation Details

### Security
- All endpoints protected with JWT authentication
- Role-based access control:
  - CREATOR for submission endpoints
  - BRAND for review endpoints
- Task ownership validation (creator can only submit their own tasks)
- Campaign ownership validation (brand can only review tasks from their campaigns)

### Validation & Business Rules

**Submit Draft:**
- Campaign must require pre-approval
- Task status must be PENDING or DRAFT_REVISION_REQUESTED
- Task must belong to creator

**Submit Live:**
- **No pre-approval:** Task status must be PENDING
- **With pre-approval:** Task status must be DRAFT_APPROVED
- Task must belong to creator

**Review Draft:**
- Task status must be DRAFT_SUBMITTED
- Campaign must belong to brand
- Actions: APPROVE or REQUEST_REVISION

**Review Live:**
- Task status must be LIVE_SUBMITTED
- Campaign must belong to brand
- Actions: APPROVE, REJECT, or REQUEST_REVISION

### Status Flow

**With Pre-Approval:**
```
PENDING → DRAFT_SUBMITTED → DRAFT_APPROVED → LIVE_SUBMITTED → LIVE_APPROVED
                              ↓
                    DRAFT_REVISION_REQUESTED → DRAFT_SUBMITTED (resubmit)
```

**Without Pre-Approval:**
```
PENDING → LIVE_SUBMITTED → LIVE_APPROVED / LIVE_REJECTED
```

### Review Tracking
- All reviews track:
  - Who reviewed (`reviewedByBrandUserId`)
  - When reviewed (`reviewedAt`)
  - Review note (`lastReviewNote`)

## API Usage Examples

### Submit Draft Content
```bash
POST /api/tasks/clx444/submit-draft
Authorization: Bearer <token>
Content-Type: application/json

{
  "draftAssetLink": "https://drive.google.com/file/d/example",
  "draftCaption": "Check out this amazing product! #stylek @brandname"
}
```

### Submit Live Content
```bash
POST /api/tasks/clx444/submit-live
Authorization: Bearer <token>
Content-Type: application/json

{
  "livePostLink": "https://instagram.com/p/example",
  "liveScreenshotLink": "https://drive.google.com/file/d/screenshot"
}
```

### Get Campaign Tasks (Brand)
```bash
GET /api/campaigns/clx1234567890/tasks
Authorization: Bearer <token>
```

**Response:**
```json
[
  {
    "id": "clx444",
    "deliverableType": "INSTAGRAM_REELS",
    "status": "DRAFT_SUBMITTED",
    "draftAssetLink": "https://drive.google.com/file/d/example",
    "draftCaption": "Check out this amazing product!",
    "creator": {
      "id": "clx222",
      "displayName": "John Creator",
      "avatarUrl": "https://example.com/avatar.jpg",
      "platforms": [
        {
          "platformType": "INSTAGRAM",
          "handle": "@johncreator",
          "followers": 50000
        }
      ]
    },
    "application": {
      "id": "clx111",
      "selectedPlatform": "INSTAGRAM",
      "selectedPlatformHandle": "@johncreator"
    },
    "campaignDeliverable": {
      "captionGuideline": "Create engaging content",
      "requiredHashtags": ["#stylek"],
      "requiredMentions": ["@brandname"]
    },
    "reviewedByBrandUser": null,
    "reviewedAt": null
  }
]
```

### Review Draft (Approve)
```bash
POST /api/tasks/clx444/review-draft
Authorization: Bearer <token>
Content-Type: application/json

{
  "action": "APPROVE",
  "note": "Great content! Please proceed with posting."
}
```

### Review Draft (Request Revision)
```bash
POST /api/tasks/clx444/review-draft
Authorization: Bearer <token>
Content-Type: application/json

{
  "action": "REQUEST_REVISION",
  "note": "Please add more product features in the caption and use the required hashtags."
}
```

### Review Live (Approve)
```bash
POST /api/tasks/clx444/review-live
Authorization: Bearer <token>
Content-Type: application/json

{
  "action": "APPROVE",
  "note": "Content approved! Great work."
}
```

### Review Live (Reject)
```bash
POST /api/tasks/clx444/review-live
Authorization: Bearer <token>
Content-Type: application/json

{
  "action": "REJECT",
  "note": "Content does not meet campaign guidelines. Missing required hashtags."
}
```

### Review Live (Request Revision)
```bash
POST /api/tasks/clx444/review-live
Authorization: Bearer <token>
Content-Type: application/json

{
  "action": "REQUEST_REVISION",
  "note": "Please update the caption to include all required hashtags."
}
```

## Swagger Documentation

All endpoints are documented with:
- Operation summaries
- Request/response examples
- Error responses (404, 403, 400)
- Bearer auth requirement

Access Swagger UI at: `http://localhost:4000/api/docs`

## Phase 5 Output ✅

✅ **Semua alur konten (draft & live) udah bisa jalan, belum ada uang yang bergerak.**

The complete content submission and review flow is now working:
1. Creator submits draft (if pre-approval required) → DRAFT_SUBMITTED
2. Brand reviews draft → DRAFT_APPROVED or DRAFT_REVISION_REQUESTED
3. Creator submits live content → LIVE_SUBMITTED
4. Brand reviews live content → LIVE_APPROVED / LIVE_REJECTED / REQUEST_REVISION
5. **Note:** Payout trigger on LIVE_APPROVED will be implemented in Phase 6

## Next Steps

**Ready to proceed to Phase 6 – Wallet & Ledger!**

Phase 5 is complete. The content submission and review workflow is fully functional:
- Creators can submit draft and live content
- Brands can review and approve/reject content
- Status transitions are properly validated
- Review history is tracked

---

**Phase 5 Status: ✅ COMPLETE**

