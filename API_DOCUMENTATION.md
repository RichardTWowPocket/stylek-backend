# StyleK Backend API Documentation

**Version:** 1.0  
**Base URL:** `http://localhost:4000/api` (development)  
**Authentication:** JWT Bearer Token

---

## Table of Contents

1. [Authentication](#authentication)
2. [Health Check](#health-check)
3. [Auth Endpoints](#auth-endpoints)
4. [Brand Endpoints](#brand-endpoints)
5. [Creator Endpoints](#creator-endpoints)
6. [Campaign Endpoints](#campaign-endpoints)
7. [Application Endpoints](#application-endpoints)
8. [Task Endpoints](#task-endpoints)
9. [Wallet Endpoints](#wallet-endpoints)
10. [Notification Endpoints](#notification-endpoints)
11. [Admin Endpoints](#admin-endpoints)
12. [Common Data Types](#common-data-types)
13. [Error Responses](#error-responses)

## Quick Reference

### Public Endpoints (No Auth Required)
- `GET /` - API welcome
- `GET /health` - Health check
- `GET /campaigns` - Discover campaigns
- `GET /campaigns/:id` - Campaign details
- `POST /auth/register` - Register user
- `POST /auth/login` - Login user
- `POST /auth/google` - Google OAuth

### Brand Endpoints (Requires BRAND role)
- `GET /brands/me` - Get brand profile
- `PUT /brands/me` - Update brand profile
- `PUT /brands/me/channels` - Update channels
- `POST /brands/me/verify-request` - Request verification
- `GET /brands/me/campaigns` - Get brand campaigns
- `POST /campaigns` - Create campaign
- `PUT /campaigns/:id` - Update campaign
- `POST /campaigns/:id/publish` - Publish campaign
- `GET /campaigns/:id/tasks` - Get campaign tasks
- `GET /campaigns/:campaignId/applications` - Get applicants
- `POST /campaigns/:campaignId/applications/:applicationId/accept` - Accept applicant
- `POST /campaigns/:campaignId/applications/:applicationId/reject` - Reject applicant
- `POST /tasks/:id/review-draft` - Review draft content
- `POST /tasks/:id/review-live` - Review live content
- `POST /wallet/brand/topups` - Request top-up
- `GET /wallet/brand/transactions` - Get transactions

### Creator Endpoints (Requires CREATOR role)
- `GET /creators/me` - Get creator profile
- `PUT /creators/me` - Update creator profile
- `PUT /creators/me/platforms` - Update platforms
- `PUT /creators/me/bank` - Update bank info
- `GET /creators/me/applications` - Get applications
- `GET /creators/me/campaigns` - Get accepted campaigns
- `GET /creators/me/tasks` - Get tasks
- `POST /campaigns/:campaignId/applications` - Apply to campaign
- `POST /tasks/:id/submit-draft` - Submit draft
- `POST /tasks/:id/submit-live` - Submit live content
- `GET /wallet/creator` - Get wallet (includes summary & transactions)
- `POST /wallet/creator/withdrawals` - Request withdrawal

### Admin Endpoints (Requires ADMIN role)
- `GET /admin/topups` - Get top-up requests
- `POST /admin/topups/:id/approve` - Approve top-up
- `POST /admin/topups/:id/reject` - Reject top-up
- `GET /admin/withdrawals` - Get withdrawal requests
- `POST /admin/withdrawals/:id/approve` - Approve withdrawal
- `POST /admin/withdrawals/:id/reject` - Reject withdrawal
- `GET /admin/brands` - Get brands
- `POST /admin/brands/:id/verify` - Verify brand
- `GET /admin/creators` - Get creators
- `POST /admin/users/:id/suspend` - Suspend/unsuspend user
- `GET /admin/campaigns` - Get campaigns
- `GET /admin/logs/wallet` - Get wallet logs

### Global Endpoints (All Authenticated Users)
- `GET /auth/me` - Get current user
- `GET /notifications` - Get notifications
- `POST /notifications/:id/read` - Mark notification read
- `POST /notifications/read-all` - Mark all read

---

## Authentication

Most endpoints require JWT authentication. Include the token in the Authorization header:

```
Authorization: Bearer <your_jwt_token>
```

**Token Format:**
- Obtained from `/auth/login` or `/auth/register`
- Valid for 7 days (configurable)
- Contains: `id`, `email`, `role`, `brandId`, `creatorId`

---

## Health Check

### GET `/`
**Public Endpoint**

Get API welcome message.

**Response:**
```json
"Welcome to StyleK API"
```

---

### GET `/health`
**Public Endpoint**

Health check endpoint.

**Response:**
```json
{
  "status": "ok",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

---

## Auth Endpoints

### POST `/auth/register`
**Public Endpoint**

Register a new user.

**Request Body:**
```json
{
  "email": "john@example.com",
  "name": "John Doe",
  "password": "securePassword123",
  "phoneNumber": "+628123456789",
  "role": "BRAND" // or "CREATOR" or "ADMIN"
}
```

**Required Fields:**
- `email` (string, valid email format)
- `password` (string, min 8 characters)
- `role` (enum: "BRAND" | "CREATOR" | "ADMIN")

**Optional Fields:**
- `name` (string)
- `phoneNumber` (string)

**Response (201 Created):**
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "clx1234567890",
    "email": "john@example.com",
    "name": "John Doe",
    "role": "BRAND",
    "brandId": "clx9876543210", // if role is BRAND
    "creatorId": null
  }
}
```

**Error Responses:**
- `409 Conflict`: Email or phone already exists

---

### POST `/auth/login`
**Public Endpoint**

Login user with email and password.

**Request Body:**
```json
{
  "email": "john@example.com",
  "password": "securePassword123"
}
```

**Response (200 OK):**
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "clx1234567890",
    "email": "john@example.com",
    "name": "John Doe",
    "role": "BRAND",
    "brandId": "clx9876543210",
    "creatorId": null
  }
}
```

**Error Responses:**
- `401 Unauthorized`: Invalid credentials

---

### POST `/auth/google`
**Public Endpoint**

Authenticate with Google OAuth token.

**Request Body:**
```json
{
  "idToken": "google_id_token_here"
}
```

**Response (200 OK):**
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "clx1234567890",
    "email": "john@gmail.com",
    "name": "John Doe",
    "role": "BRAND"
  }
}
```

**Error Responses:**
- `401 Unauthorized`: Invalid Google token

---

### GET `/auth/me`
**Requires Authentication**

Get current user profile.

**Response (200 OK):**
```json
{
  "id": "clx1234567890",
  "email": "john@example.com",
  "name": "John Doe",
  "role": "BRAND",
  "image": "https://example.com/avatar.jpg",
  "phoneNumber": "+628123456789",
  "emailVerified": "2024-01-01T00:00:00.000Z",
  "isSuspended": false,
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-01T00:00:00.000Z",
  "hasBrand": true,
  "hasCreator": false,
  "brand": {
    // Brand profile object if hasBrand is true
  },
  "creator": null
}
```

**Error Responses:**
- `401 Unauthorized`: Invalid or missing token

---

### POST `/auth/complete-brand-profile`
**Requires Authentication (BRAND role)**

Complete brand profile setup after registration.

**Request Body:**
```json
{
  "name": "My Awesome Brand",
  "brandType": "BRAND", // or "AGENCY" or "ONLINESHOP"
  "description": "We sell amazing products",
  "category": "Fashion",
  "city": "Jakarta",
  "province": "DKI Jakarta"
}
```

**Required Fields:**
- `name` (string)

**Optional Fields:**
- `brandType` (enum: "BRAND" | "AGENCY" | "ONLINESHOP")
- `description` (string)
- `category` (string)
- `city` (string)
- `province` (string)

**Response (201 Created):**
```json
{
  "id": "clx9876543210",
  "name": "My Awesome Brand",
  "brandType": "BRAND",
  "description": "We sell amazing products",
  "category": "Fashion",
  "city": "Jakarta",
  "province": "DKI Jakarta",
  "verifyStatus": "UNVERIFIED",
  "createdAt": "2024-01-01T00:00:00.000Z"
}
```

**Error Responses:**
- `400 Bad Request`: Brand profile already exists
- `401 Unauthorized`: Invalid token
- `403 Forbidden`: Not a BRAND user

---

### POST `/auth/complete-creator-profile`
**Requires Authentication (CREATOR role)**

Complete creator profile setup after registration.

**Request Body:**
```json
{
  "displayName": "John Creator",
  "creatorType": "INDIVIDUAL", // or "AGENCY_CREATOR"
  "bio": "Fashion & Lifestyle Content Creator",
  "mainNiche": "Fashion",
  "city": "Jakarta",
  "province": "DKI Jakarta"
}
```

**Required Fields:**
- `displayName` (string)

**Optional Fields:**
- `creatorType` (enum: "INDIVIDUAL" | "AGENCY_CREATOR")
- `bio` (string)
- `mainNiche` (string)
- `city` (string)
- `province` (string)

**Response (201 Created):**
```json
{
  "id": "clx9876543210",
  "displayName": "John Creator",
  "creatorType": "INDIVIDUAL",
  "bio": "Fashion & Lifestyle Content Creator",
  "mainNiche": "Fashion",
  "city": "Jakarta",
  "province": "DKI Jakarta",
  "verifyStatus": "UNVERIFIED",
  "createdAt": "2024-01-01T00:00:00.000Z"
}
```

**Error Responses:**
- `400 Bad Request`: Creator profile already exists
- `401 Unauthorized`: Invalid token
- `403 Forbidden`: Not a CREATOR user

---

## Brand Endpoints

All brand endpoints require **BRAND** role authentication.

### GET `/brands/me`
**Requires Authentication (BRAND role)**

Get current brand profile.

**Response (200 OK):**
```json
{
  "id": "clx9876543210",
  "name": "My Awesome Brand",
  "brandType": "BRAND",
  "logoUrl": "https://example.com/logo.png",
  "bannerUrl": "https://example.com/banner.png",
  "description": "We sell amazing products",
  "category": "Fashion",
  "city": "Jakarta",
  "province": "DKI Jakarta",
  "verifyStatus": "UNVERIFIED", // or "VERIFIED"
  "verifyRejectedReason": null,
  "channels": [
    {
      "id": "clx111",
      "type": "SHOPEE",
      "label": "Shopee Official Store",
      "url": "https://shopee.co.id/brand-name"
    }
  ],
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-01T00:00:00.000Z"
}
```

**Error Responses:**
- `403 Forbidden`: Not a BRAND user
- `404 Not Found`: Brand profile not found

---

### PUT `/brands/me`
**Requires Authentication (BRAND role)**

Update brand profile.

**Request Body:**
```json
{
  "name": "Updated Brand Name",
  "brandType": "BRAND",
  "logoUrl": "https://example.com/new-logo.png",
  "bannerUrl": "https://example.com/new-banner.png",
  "description": "Updated description",
  "category": "Beauty",
  "city": "Bandung",
  "province": "Jawa Barat"
}
```

**All fields are optional** - only include fields you want to update.

**Response (200 OK):**
```json
{
  "id": "clx9876543210",
  "name": "Updated Brand Name",
  // ... updated fields
}
```

**Error Responses:**
- `403 Forbidden`: Not a BRAND user
- `404 Not Found`: Brand profile not found

---

### PUT `/brands/me/channels`
**Requires Authentication (BRAND role)**

Update brand channels.

**Request Body:**
```json
{
  "channels": [
    {
      "type": "SHOPEE",
      "label": "Shopee Official Store",
      "url": "https://shopee.co.id/brand-name"
    },
    {
      "type": "INSTAGRAM",
      "label": "Instagram Official",
      "url": "https://instagram.com/brandname"
    }
  ]
}
```

**Channel Types:**
- `SHOPEE`
- `TOKOPEDIA`
- `TIKTOK_SHOP`
- `INSTAGRAM`
- `WEBSITE`
- `OTHER`

**Required Fields:**
- `channels` (array, min 1 item)
- Each channel: `type` (string), `url` (string)
- Optional: `label` (string)

**Response (200 OK):**
```json
{
  "channels": [
    {
      "id": "clx111",
      "type": "SHOPEE",
      "label": "Shopee Official Store",
      "url": "https://shopee.co.id/brand-name"
    }
  ]
}
```

**Error Responses:**
- `400 Bad Request`: At least one channel is required
- `403 Forbidden`: Not a BRAND user
- `404 Not Found`: Brand profile not found

---

### POST `/brands/me/verify-request`
**Requires Authentication (BRAND role)**

Request brand verification.

**Request Body:**
```json
{
  "documentUrl": "https://example.com/verification-doc.pdf",
  "notes": "Additional notes for verification"
}
```

**Required Fields:**
- `documentUrl` (string, URL to verification document)

**Optional Fields:**
- `notes` (string)

**Response (201 Created):**
```json
{
  "id": "clx9876543210",
  "verifyStatus": "PENDING",
  "documentUrl": "https://example.com/verification-doc.pdf",
  "notes": "Additional notes for verification"
}
```

**Error Responses:**
- `400 Bad Request`: Brand is already verified
- `403 Forbidden`: Not a BRAND user
- `404 Not Found`: Brand profile not found

---

### GET `/brands/me/campaigns`
**Requires Authentication (BRAND role)**

Get all campaigns for current brand.

**Response (200 OK):**
```json
{
  "data": [
    {
      "id": "clx222",
      "title": "Summer Fashion Collection Campaign",
      "status": "OPEN",
      "campaignType": "PRODUCT_SEEDING",
      "promoType": "PHYSICAL_PRODUCT",
      "slots": 10,
      "filledSlots": 3,
      "applyEndDate": "2024-06-15T23:59:59Z",
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
  ],
  "total": 1
}
```

**Error Responses:**
- `403 Forbidden`: Not a BRAND user
- `404 Not Found`: Brand profile not found

---

## Creator Endpoints

All creator endpoints require **CREATOR** role authentication.

### GET `/creators/me`
**Requires Authentication (CREATOR role)**

Get current creator profile.

**Response (200 OK):**
```json
{
  "id": "clx9876543210",
  "displayName": "John Creator",
  "creatorType": "INDIVIDUAL",
  "avatarUrl": "https://example.com/avatar.jpg",
  "bio": "Fashion & Lifestyle Content Creator",
  "mainNiche": "Fashion",
  "additionalNiches": ["Beauty", "Lifestyle"],
  "city": "Jakarta",
  "province": "DKI Jakarta",
  "gender": "Male",
  "ageRange": "AGE_25_34",
  "verifyStatus": "UNVERIFIED",
  "platforms": [
    {
      "id": "clx333",
      "platformType": "INSTAGRAM",
      "handle": "@johncreator",
      "profileUrl": "https://instagram.com/johncreator",
      "followers": 50000,
      "avgViews": 10000,
      "avgLikes": 500,
      "isPrimary": true
    }
  ],
  "bankAccountName": "John Doe",
  "bankAccountNumber": "1234567890",
  "bankName": "Bank BCA",
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-01T00:00:00.000Z"
}
```

**Error Responses:**
- `403 Forbidden`: Not a CREATOR user
- `404 Not Found`: Creator profile not found

---

### PUT `/creators/me`
**Requires Authentication (CREATOR role)**

Update creator profile.

**Request Body:**
```json
{
  "displayName": "Updated Creator Name",
  "creatorType": "INDIVIDUAL",
  "avatarUrl": "https://example.com/new-avatar.jpg",
  "bio": "Updated bio",
  "mainNiche": "Beauty",
  "additionalNiches": ["Fashion", "Lifestyle"],
  "city": "Bandung",
  "province": "Jawa Barat",
  "gender": "Female",
  "ageRange": "AGE_25_34"
}
```

**All fields are optional** - only include fields you want to update.

**Response (200 OK):**
```json
{
  "id": "clx9876543210",
  "displayName": "Updated Creator Name",
  // ... updated fields
}
```

**Error Responses:**
- `403 Forbidden`: Not a CREATOR user
- `404 Not Found`: Creator profile not found

---

### PUT `/creators/me/platforms`
**Requires Authentication (CREATOR role)**

Update creator platforms.

**Request Body:**
```json
{
  "platforms": [
    {
      "platformType": "INSTAGRAM",
      "handle": "@johncreator",
      "profileUrl": "https://instagram.com/johncreator",
      "followers": 50000,
      "avgViews": 10000,
      "avgLikes": 500,
      "isPrimary": true
    },
    {
      "platformType": "TIKTOK",
      "handle": "@johncreator",
      "profileUrl": "https://tiktok.com/@johncreator",
      "followers": 30000,
      "avgViews": 5000,
      "avgLikes": 200,
      "isPrimary": false
    }
  ]
}
```

**Platform Types:**
- `INSTAGRAM`
- `TIKTOK`
- `YOUTUBE`
- `BLOG`
- `X_TWITTER`

**Required Fields:**
- `platforms` (array, min 1 item)
- Each platform: `platformType`, `handle`, `profileUrl`, `followers`
- Optional: `avgViews`, `avgLikes`, `isPrimary` (boolean, exactly one must be true)

**Response (200 OK):**
```json
{
  "platforms": [
    {
      "id": "clx333",
      "platformType": "INSTAGRAM",
      "handle": "@johncreator",
      "profileUrl": "https://instagram.com/johncreator",
      "followers": 50000,
      "avgViews": 10000,
      "avgLikes": 500,
      "isPrimary": true
    }
  ]
}
```

**Error Responses:**
- `400 Bad Request`: At least one platform required or multiple primary platforms
- `403 Forbidden`: Not a CREATOR user
- `404 Not Found`: Creator profile not found

---

### PUT `/creators/me/bank`
**Requires Authentication (CREATOR role)**

Update creator bank information.

**Request Body:**
```json
{
  "bankAccountName": "John Doe",
  "bankAccountNumber": "1234567890",
  "bankName": "Bank BCA"
}
```

**Required Fields:**
- `bankAccountName` (string)
- `bankAccountNumber` (string)
- `bankName` (string)

**Response (200 OK):**
```json
{
  "bankAccountName": "John Doe",
  "bankAccountNumber": "1234567890",
  "bankName": "Bank BCA"
}
```

**Error Responses:**
- `403 Forbidden`: Not a CREATOR user
- `404 Not Found`: Creator profile not found

---

### GET `/creators/me/applications`
**Requires Authentication (CREATOR role)**

Get creator applications.

**Query Parameters:**
- `status` (optional): Filter by status (`APPLIED`, `ACCEPTED`, `REJECTED`, `WAITLISTED`, `CANCELED_BY_CREATOR`, `CANCELED_BY_BRAND`)
- `page` (optional, default: 1): Page number
- `limit` (optional, default: 20): Items per page

**Response (200 OK):**
```json
{
  "data": [
    {
      "id": "clx444",
      "campaignId": "clx222",
      "campaign": {
        "title": "Summer Fashion Collection Campaign",
        "brand": {
          "name": "My Awesome Brand"
        }
      },
      "status": "ACCEPTED",
      "selectedPlatform": "INSTAGRAM",
      "selectedPlatformHandle": "@johncreator",
      "applyNote": "I have experience creating fashion content",
      "sampleContentUrls": ["https://instagram.com/p/example1"],
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
  ],
  "total": 1,
  "page": 1,
  "limit": 20
}
```

**Error Responses:**
- `403 Forbidden`: Not a CREATOR user
- `404 Not Found`: Creator profile not found

---

### GET `/creators/me/campaigns`
**Requires Authentication (CREATOR role)**

Get creator campaigns (accepted applications).

**Response (200 OK):**
```json
{
  "data": [
    {
      "id": "clx222",
      "title": "Summer Fashion Collection Campaign",
      "status": "ONGOING",
      "brand": {
        "name": "My Awesome Brand",
        "logoUrl": "https://example.com/logo.png"
      },
      "application": {
        "status": "ACCEPTED",
        "selectedPlatform": "INSTAGRAM"
      },
      "postDeadline": "2024-07-01T23:59:59Z"
    }
  ],
  "total": 1
}
```

**Error Responses:**
- `403 Forbidden`: Not a CREATOR user
- `404 Not Found`: Creator profile not found

---

### GET `/creators/me/tasks`
**Requires Authentication (CREATOR role)**

Get creator tasks.

**Query Parameters:**
- `status` (optional): Filter by task status

**Response (200 OK):**
```json
{
  "data": [
    {
      "id": "clx555",
      "campaignId": "clx222",
      "campaign": {
        "title": "Summer Fashion Collection Campaign",
        "brand": {
          "name": "My Awesome Brand"
        }
      },
      "deliverableType": "INSTAGRAM_REELS",
      "status": "PENDING",
      "deadline": "2024-07-01T23:59:59Z",
      "captionGuideline": "Create engaging content showcasing the product features",
      "requiredHashtags": ["#stylek", "#fashion"],
      "requiredMentions": ["@brandname"],
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
  ],
  "total": 1
}
```

**Error Responses:**
- `403 Forbidden`: Not a CREATOR user
- `404 Not Found`: Creator profile not found

---

## Campaign Endpoints

### GET `/campaigns`
**Public Endpoint** (Cached for 30-60 seconds)

Discover campaigns. Available to public and CREATOR role.

**Query Parameters:**
- `category` (optional): Filter by category
- `location` (optional): Filter by location
- `city` (optional): Filter by city
- `province` (optional): Filter by province
- `platform` (optional): Filter by required platform/deliverable type
  - Values: `INSTAGRAM_POST`, `INSTAGRAM_REELS`, `INSTAGRAM_STORY`, `TIKTOK_VIDEO`, `YOUTUBE_SHORT`, `YOUTUBE_VIDEO`, `MARKETPLACE_REVIEW`, `BLOG_ARTICLE`
- `rewardType` (optional): Filter by reward type
  - Values: `FREE_PRODUCT`, `FREE_PRODUCT_PLUS_FEE`, `CASHBACK_AFTER_PURCHASE`
- `campaignType` (optional): Filter by campaign type
  - Values: `PRODUCT_SEEDING`, `STORE_VISIT`, `DELIVERY_REVIEW`
- `promoType` (optional): Filter by promo type
  - Values: `PHYSICAL_PRODUCT`, `STORE_VISIT`, `SERVICE`
- `page` (optional, default: 1): Page number
- `limit` (optional, default: 20, max: 50): Items per page

**Response (200 OK):**
```json
{
  "data": [
    {
      "id": "clx222",
      "title": "Summer Fashion Collection Campaign",
      "status": "OPEN",
      "campaignType": "PRODUCT_SEEDING",
      "promoType": "PHYSICAL_PRODUCT",
      "productName": "Summer Dress Collection",
      "productImages": ["https://example.com/product1.jpg"],
      "productLink": "https://shopee.co.id/product-link",
      "rewardType": "FREE_PRODUCT_PLUS_FEE",
      "feePerCreator": 50000,
      "estimatedProductValue": 150000,
      "slots": 10,
      "filledSlots": 3,
      "eligibleRegions": ["Jakarta", "Bandung"],
      "applyStartDate": "2024-06-01T00:00:00Z",
      "applyEndDate": "2024-06-15T23:59:59Z",
      "postDeadline": "2024-07-01T23:59:59Z",
      "brand": {
        "name": "My Awesome Brand",
        "logoUrl": "https://example.com/logo.png",
        "category": "Fashion",
        "city": "Jakarta"
      },
      "deliverables": [
        {
          "deliverableType": "INSTAGRAM_REELS",
          "quantity": 1
        }
      ]
    }
  ],
  "total": 1,
  "page": 1,
  "limit": 20
}
```

---

### GET `/campaigns/:id`
**Public Endpoint**

Get campaign details.

**Path Parameters:**
- `id` (string): Campaign ID

**Response (200 OK):**
```json
{
  "id": "clx222",
  "title": "Summer Fashion Collection Campaign",
  "status": "OPEN",
  "campaignType": "PRODUCT_SEEDING",
  "promoType": "PHYSICAL_PRODUCT",
  "goals": ["BRAND_AWARENESS", "SOCIAL_CONTENT"],
  "productName": "Summer Dress Collection",
  "productImages": ["https://example.com/product1.jpg", "https://example.com/product2.jpg"],
  "productLink": "https://shopee.co.id/product-link",
  "normalPrice": 299000,
  "rewardType": "FREE_PRODUCT_PLUS_FEE",
  "feePerCreator": 50000,
  "estimatedProductValue": 150000,
  "slots": 10,
  "filledSlots": 3,
  "eligibleRegions": ["Jakarta", "Bandung", "Surabaya"],
  "applyStartDate": "2024-06-01T00:00:00Z",
  "applyEndDate": "2024-06-15T23:59:59Z",
  "announcementDate": "2024-06-20T00:00:00Z",
  "postDeadline": "2024-07-01T23:59:59Z",
  "requirePreApproval": false,
  "briefAttachmentUrl": "https://example.com/brief.pdf",
  "brand": {
    "id": "clx9876543210",
    "name": "My Awesome Brand",
    "logoUrl": "https://example.com/logo.png",
    "bannerUrl": "https://example.com/banner.png",
    "description": "We sell amazing products",
    "category": "Fashion",
    "city": "Jakarta",
    "province": "DKI Jakarta",
    "verifyStatus": "VERIFIED",
    "channels": [
      {
        "type": "SHOPEE",
        "label": "Shopee Official Store",
        "url": "https://shopee.co.id/brand-name"
      }
    ]
  },
  "deliverables": [
    {
      "deliverableType": "INSTAGRAM_REELS",
      "quantity": 1,
      "captionGuideline": "Create engaging content showcasing the product features",
      "requiredHashtags": ["#stylek", "#fashion"],
      "requiredMentions": ["@brandname"],
      "promoCodeOrLink": "PROMO123"
    },
    {
      "deliverableType": "INSTAGRAM_STORY",
      "quantity": 1,
      "captionGuideline": "Share your first impression",
      "requiredHashtags": ["#stylek"],
      "requiredMentions": ["@brandname"]
    }
  ],
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-01T00:00:00.000Z"
}
```

**Error Responses:**
- `404 Not Found`: Campaign not found

---

### POST `/campaigns`
**Requires Authentication (BRAND role)**

Create a new campaign.

**Request Body:**
```json
{
  "title": "Summer Fashion Collection Campaign",
  "goals": ["BRAND_AWARENESS", "SOCIAL_CONTENT"],
  "campaignType": "PRODUCT_SEEDING",
  "promoType": "PHYSICAL_PRODUCT",
  "productName": "Summer Dress Collection",
  "productImages": [
    "https://example.com/product1.jpg",
    "https://example.com/product2.jpg"
  ],
  "productLink": "https://shopee.co.id/product-link",
  "normalPrice": 299000,
  "rewardType": "FREE_PRODUCT_PLUS_FEE",
  "feePerCreator": 50000,
  "estimatedProductValue": 150000,
  "slots": 10,
  "eligibleRegions": ["Jakarta", "Bandung", "Surabaya"],
  "applyStartDate": "2024-06-01T00:00:00Z",
  "applyEndDate": "2024-06-15T23:59:59Z",
  "announcementDate": "2024-06-20T00:00:00Z",
  "postDeadline": "2024-07-01T23:59:59Z",
  "requirePreApproval": false,
  "briefAttachmentUrl": "https://example.com/brief.pdf",
  "deliverables": [
    {
      "deliverableType": "INSTAGRAM_REELS",
      "quantity": 1,
      "captionGuideline": "Create engaging content showcasing the product features",
      "requiredHashtags": ["#stylek", "#fashion"],
      "requiredMentions": ["@brandname"],
      "promoCodeOrLink": "PROMO123"
    }
  ]
}
```

**Required Fields:**
- `title` (string)
- `goals` (array of strings: `BRAND_AWARENESS`, `REVIEW_MARKETPLACE`, `SOCIAL_CONTENT`, `TRAFFIC_TO_STORE`, `COLLECT_UGC`)
- `campaignType` (enum: `PRODUCT_SEEDING`, `STORE_VISIT`, `DELIVERY_REVIEW`)
- `promoType` (enum: `PHYSICAL_PRODUCT`, `STORE_VISIT`, `SERVICE`)
- `productName` (string)
- `productImages` (array of strings, min 1)
- `rewardType` (enum: `FREE_PRODUCT`, `FREE_PRODUCT_PLUS_FEE`, `CASHBACK_AFTER_PURCHASE`)
- `slots` (number, min 1)
- `eligibleRegions` (array of strings, min 1)
- `applyStartDate` (ISO date string)
- `applyEndDate` (ISO date string)
- `postDeadline` (ISO date string)
- `deliverables` (array, min 1)

**Optional Fields:**
- `productLink` (string)
- `normalPrice` (number)
- `feePerCreator` (number, required if `rewardType` is `FREE_PRODUCT_PLUS_FEE` or `CASHBACK_AFTER_PURCHASE`)
- `estimatedProductValue` (number)
- `announcementDate` (ISO date string)
- `requirePreApproval` (boolean, default: false)
- `briefAttachmentUrl` (string)

**Deliverable Required Fields:**
- `deliverableType` (enum: `INSTAGRAM_POST`, `INSTAGRAM_REELS`, `INSTAGRAM_STORY`, `TIKTOK_VIDEO`, `YOUTUBE_SHORT`, `YOUTUBE_VIDEO`, `MARKETPLACE_REVIEW`, `BLOG_ARTICLE`)
- `quantity` (number, min 1)

**Deliverable Optional Fields:**
- `captionGuideline` (string)
- `requiredHashtags` (array of strings)
- `requiredMentions` (array of strings)
- `promoCodeOrLink` (string)

**Response (201 Created):**
```json
{
  "id": "clx222",
  "title": "Summer Fashion Collection Campaign",
  "status": "DRAFT",
  // ... all campaign fields
}
```

**Error Responses:**
- `400 Bad Request`: Invalid campaign data
- `403 Forbidden`: Not a BRAND user
- `404 Not Found`: Brand profile not found

---

### PUT `/campaigns/:id`
**Requires Authentication (BRAND role)**

Update a campaign. Only allowed for campaigns with status `DRAFT` or `OPEN`.

**Path Parameters:**
- `id` (string): Campaign ID

**Request Body:**
Same as POST `/campaigns` - all fields optional.

**Response (200 OK):**
```json
{
  "id": "clx222",
  "title": "Updated Campaign Title",
  // ... updated campaign fields
}
```

**Error Responses:**
- `400 Bad Request`: Cannot update campaign with current status
- `403 Forbidden`: Not authorized or not campaign owner
- `404 Not Found`: Campaign not found

---

### POST `/campaigns/:id/publish`
**Requires Authentication (BRAND role)**

Publish a campaign (changes status from `DRAFT` to `OPEN`). Locks funds in brand wallet.

**Path Parameters:**
- `id` (string): Campaign ID

**Headers:**
- `Idempotency-Key` (optional): UUID for idempotent requests
- `X-Request-Id` (optional): Request ID for tracking

**Response (200 OK):**
```json
{
  "id": "clx222",
  "status": "OPEN",
  "message": "Campaign published successfully"
}
```

**Error Responses:**
- `400 Bad Request`: Cannot publish campaign with current status or insufficient balance
- `403 Forbidden`: Not authorized or not campaign owner
- `404 Not Found`: Campaign not found

**Error Code:**
- `INSUFFICIENT_BALANCE`: Brand wallet balance is insufficient to lock funds

---

### GET `/campaigns/:id/tasks`
**Requires Authentication (BRAND role)**

Get all tasks for a campaign.

**Path Parameters:**
- `id` (string): Campaign ID

**Response (200 OK):**
```json
{
  "data": [
    {
      "id": "clx555",
      "creatorId": "clx666",
      "creator": {
        "displayName": "John Creator",
        "avatarUrl": "https://example.com/avatar.jpg"
      },
      "deliverableType": "INSTAGRAM_REELS",
      "status": "PENDING",
      "draftAssetLink": null,
      "draftCaption": null,
      "livePostLink": null,
      "liveScreenshotLink": null,
      "lastReviewNote": null,
      "reviewedBy": null,
      "reviewedAt": null,
      "deadline": "2024-07-01T23:59:59Z",
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
  ],
  "total": 1
}
```

**Error Responses:**
- `403 Forbidden`: Not a BRAND user
- `404 Not Found`: Campaign or Brand profile not found

---

### POST `/campaigns/:id/complete`
**Requires Authentication (BRAND role)**

Complete campaign and unlock remaining funds.

**Path Parameters:**
- `id` (string): Campaign ID

**Headers:**
- `X-Request-Id` (optional): Request ID for tracking

**Response (200 OK):**
```json
{
  "id": "clx222",
  "status": "COMPLETED",
  "message": "Campaign completed and remaining funds unlocked"
}
```

**Error Responses:**
- `403 Forbidden`: Not authorized or not campaign owner
- `404 Not Found`: Campaign not found

---

## Application Endpoints

### POST `/campaigns/:campaignId/applications`
**Requires Authentication (CREATOR role)**

Apply to a campaign.

**Path Parameters:**
- `campaignId` (string): Campaign ID

**Request Body:**
```json
{
  "selectedPlatform": "INSTAGRAM",
  "selectedPlatformHandle": "@johncreator",
  "applyNote": "I have experience creating fashion content and my audience matches your target demographic.",
  "sampleContentUrls": [
    "https://instagram.com/p/example1",
    "https://instagram.com/p/example2"
  ]
}
```

**Required Fields:**
- `selectedPlatform` (enum: `INSTAGRAM`, `TIKTOK`, `YOUTUBE`, `BLOG`, `X_TWITTER`)

**Optional Fields:**
- `selectedPlatformHandle` (string)
- `applyNote` (string)
- `sampleContentUrls` (array of strings)

**Response (201 Created):**
```json
{
  "id": "clx444",
  "campaignId": "clx222",
  "creatorId": "clx666",
  "status": "APPLIED",
  "selectedPlatform": "INSTAGRAM",
  "selectedPlatformHandle": "@johncreator",
  "applyNote": "I have experience creating fashion content...",
  "sampleContentUrls": ["https://instagram.com/p/example1"],
  "createdAt": "2024-01-01T00:00:00.000Z"
}
```

**Error Responses:**
- `400 Bad Request`: Invalid application data or already applied
- `403 Forbidden`: Not a CREATOR user
- `404 Not Found`: Campaign or Creator profile not found

---

### GET `/campaigns/:campaignId/applications`
**Requires Authentication (BRAND role)**

Get applicants for a campaign.

**Path Parameters:**
- `campaignId` (string): Campaign ID

**Response (200 OK):**
```json
{
  "data": [
    {
      "id": "clx444",
      "creatorId": "clx666",
      "creator": {
        "displayName": "John Creator",
        "avatarUrl": "https://example.com/avatar.jpg",
        "city": "Jakarta",
        "province": "DKI Jakarta",
        "mainNiche": "Fashion",
        "platforms": [
          {
            "platformType": "INSTAGRAM",
            "handle": "@johncreator",
            "followers": 50000
          }
        ]
      },
      "status": "APPLIED",
      "selectedPlatform": "INSTAGRAM",
      "selectedPlatformHandle": "@johncreator",
      "applyNote": "I have experience creating fashion content...",
      "sampleContentUrls": ["https://instagram.com/p/example1"],
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
  ],
  "total": 1,
  "summary": {
    "total": 1,
    "applied": 1,
    "accepted": 0,
    "rejected": 0,
    "waitlisted": 0
  }
}
```

**Error Responses:**
- `403 Forbidden`: Not a BRAND user
- `404 Not Found`: Campaign or Brand profile not found

---

### POST `/campaigns/:campaignId/applications/:applicationId/accept`
**Requires Authentication (BRAND role)**

Accept an application and generate tasks for the creator.

**Path Parameters:**
- `campaignId` (string): Campaign ID
- `applicationId` (string): Application ID

**Response (200 OK):**
```json
{
  "id": "clx444",
  "status": "ACCEPTED",
  "message": "Application accepted and tasks generated successfully",
  "tasks": [
    {
      "id": "clx555",
      "deliverableType": "INSTAGRAM_REELS",
      "status": "PENDING"
    }
  ]
}
```

**Error Responses:**
- `400 Bad Request`: Cannot accept application with current status
- `403 Forbidden`: Not authorized or not campaign owner
- `404 Not Found`: Application or Campaign not found

---

### POST `/campaigns/:campaignId/applications/:applicationId/reject`
**Requires Authentication (BRAND role)**

Reject an application.

**Path Parameters:**
- `campaignId` (string): Campaign ID
- `applicationId` (string): Application ID

**Response (200 OK):**
```json
{
  "id": "clx444",
  "status": "REJECTED",
  "message": "Application rejected successfully"
}
```

**Error Responses:**
- `400 Bad Request`: Cannot reject application with current status
- `403 Forbidden`: Not authorized or not campaign owner
- `404 Not Found`: Application or Campaign not found

---

## Task Endpoints

### POST `/tasks/:id/submit-draft`
**Requires Authentication (CREATOR role)**

Submit draft content for review. Only works if campaign `requirePreApproval` is `true`.

**Path Parameters:**
- `id` (string): Task ID

**Request Body:**
```json
{
  "draftAssetLink": "https://drive.google.com/file/d/example",
  "draftCaption": "Check out this amazing product! #stylek @brandname"
}
```

**Required Fields:**
- `draftAssetLink` (string, URL to draft content)
- `draftCaption` (string)

**Response (200 OK):**
```json
{
  "id": "clx555",
  "status": "DRAFT_SUBMITTED",
  "draftAssetLink": "https://drive.google.com/file/d/example",
  "draftCaption": "Check out this amazing product! #stylek @brandname",
  "message": "Draft submitted successfully"
}
```

**Error Responses:**
- `400 Bad Request`: Invalid task status or campaign does not require pre-approval
- `403 Forbidden`: Not a CREATOR user
- `404 Not Found`: Task or Creator profile not found

---

### POST `/tasks/:id/submit-live`
**Requires Authentication (CREATOR role)**

Submit live content. If `requirePreApproval` is `true`, draft must be approved first.

**Path Parameters:**
- `id` (string): Task ID

**Request Body:**
```json
{
  "livePostLink": "https://instagram.com/p/example",
  "liveScreenshotLink": "https://drive.google.com/file/d/screenshot"
}
```

**Required Fields:**
- `livePostLink` (string, URL to live post)

**Optional Fields:**
- `liveScreenshotLink` (string, URL to screenshot)

**Response (200 OK):**
```json
{
  "id": "clx555",
  "status": "LIVE_SUBMITTED",
  "livePostLink": "https://instagram.com/p/example",
  "liveScreenshotLink": "https://drive.google.com/file/d/screenshot",
  "message": "Live content submitted successfully"
}
```

**Error Responses:**
- `400 Bad Request`: Invalid task status or draft not approved
- `403 Forbidden`: Not a CREATOR user
- `404 Not Found`: Task or Creator profile not found

---

### POST `/tasks/:id/review-draft`
**Requires Authentication (BRAND role)**

Review draft content.

**Path Parameters:**
- `id` (string): Task ID

**Request Body:**
```json
{
  "action": "APPROVE", // or "REQUEST_REVISION"
  "note": "Great content! Please proceed with posting."
}
```

**Required Fields:**
- `action` (enum: `APPROVE`, `REQUEST_REVISION`)

**Optional Fields:**
- `note` (string, required if action is `REQUEST_REVISION`)

**Response (200 OK):**
```json
{
  "id": "clx555",
  "status": "DRAFT_APPROVED", // or "DRAFT_REVISION_REQUESTED"
  "lastReviewNote": "Great content! Please proceed with posting.",
  "reviewedBy": "clx9876543210",
  "reviewedAt": "2024-01-01T00:00:00.000Z",
  "message": "Draft reviewed successfully"
}
```

**Error Responses:**
- `400 Bad Request`: Invalid task status
- `403 Forbidden`: Not a BRAND user
- `404 Not Found`: Task or Brand profile not found

---

### POST `/tasks/:id/review-live`
**Requires Authentication (BRAND role)**

Review live content. Approving will trigger payment to creator.

**Path Parameters:**
- `id` (string): Task ID

**Request Body:**
```json
{
  "action": "APPROVE", // or "REJECT" or "REQUEST_REVISION"
  "note": "Content approved! Great work."
}
```

**Required Fields:**
- `action` (enum: `APPROVE`, `REJECT`, `REQUEST_REVISION`)

**Optional Fields:**
- `note` (string, recommended for `REJECT` and `REQUEST_REVISION`)

**Headers:**
- `Idempotency-Key` (optional): UUID for idempotent requests
- `X-Request-Id` (optional): Request ID for tracking

**Response (200 OK):**
```json
{
  "id": "clx555",
  "status": "LIVE_APPROVED", // or "LIVE_REJECTED" or "LIVE_REVISION_REQUESTED"
  "lastReviewNote": "Content approved! Great work.",
  "reviewedBy": "clx9876543210",
  "reviewedAt": "2024-01-01T00:00:00.000Z",
  "message": "Live content reviewed successfully"
}
```

**Error Responses:**
- `400 Bad Request`: Invalid task status or insufficient locked funds
- `403 Forbidden`: Not a BRAND user
- `404 Not Found`: Task or Brand profile not found

**Error Code:**
- `INSUFFICIENT_LOCKED_FUNDS`: Brand does not have enough locked funds to pay creator

---

## Wallet Endpoints

### POST `/wallet/brand/topups`
**Requires Authentication (BRAND role)**

Request top-up for brand wallet.

**Request Body:**
```json
{
  "amount": 1000000,
  "proofImageUrl": "https://example.com/proof.jpg"
}
```

**Required Fields:**
- `amount` (number, minimum: 50000, in Rupiah)

**Optional Fields:**
- `proofImageUrl` (string, URL to proof of payment image)

**Response (201 Created):**
```json
{
  "id": "clx777",
  "brandId": "clx9876543210",
  "amount": 1000000,
  "status": "PENDING",
  "proofImageUrl": "https://example.com/proof.jpg",
  "createdAt": "2024-01-01T00:00:00.000Z"
}
```

**Error Responses:**
- `400 Bad Request`: Invalid amount (minimum 50000)
- `403 Forbidden`: Not a BRAND user
- `404 Not Found`: Brand profile not found

---

### GET `/wallet/brand/transactions`
**Requires Authentication (BRAND role)**

Get brand wallet transactions.

**Query Parameters:**
- `type` (optional): Filter by transaction type
  - Values: `TOP_UP`, `LOCK_FUNDS`, `UNLOCK_FUNDS`, `PAYOUT_TO_CREATOR`, `ADJUSTMENT`
- `page` (optional, default: 1): Page number
- `limit` (optional, default: 20): Items per page

**Response (200 OK):**
```json
{
  "data": [
    {
      "id": "clx888",
      "type": "TOP_UP",
      "amount": 1000000,
      "description": "Top-up approved",
      "relatedCampaignId": null,
      "performedByUser": {
        "id": "clx111",
        "name": "Admin User",
        "email": "admin@example.com"
      },
      "createdAt": "2024-01-01T00:00:00.000Z"
    },
    {
      "id": "clx999",
      "type": "LOCK_FUNDS",
      "amount": -500000,
      "description": "Campaign: Summer Fashion Collection Campaign",
      "relatedCampaignId": "clx222",
      "performedByUser": {
        "id": "clx9876543210",
        "name": "Brand User",
        "email": "brand@example.com"
      },
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
  ],
  "meta": {
    "total": 2,
    "page": 1,
    "limit": 20,
    "totalPages": 1
  }
}
```

**Note:** Brand wallet summary (availableBalance, lockedBalance) can be obtained from `GET /brands/me` endpoint.

**Error Responses:**
- `403 Forbidden`: Not a BRAND user
- `404 Not Found`: Brand profile not found

---

### GET `/wallet/creator`
**Requires Authentication (CREATOR role)**

Get creator wallet balance and transactions.

**Query Parameters:**
- `type` (optional): Filter by transaction type
  - Values: `CAMPAIGN_REWARD`, `CASHBACK`, `BONUS`, `WITHDRAWAL`, `ADJUSTMENT`
- `page` (optional, default: 1): Page number
- `limit` (optional, default: 20): Items per page

**Response (200 OK):**
```json
{
  "balance": 150000,
  "pendingEarnings": 0,
  "lifetimeEarnings": 200000,
  "transactions": {
    "data": [
      {
        "id": "clx101",
        "type": "CAMPAIGN_REWARD",
        "amount": 50000,
        "description": "Campaign: Summer Fashion Collection Campaign",
        "relatedCampaignId": "clx222",
        "relatedTaskId": "clx555",
        "performedByUser": {
          "id": "clx9876543210",
          "name": "Brand User",
          "email": "brand@example.com"
        },
        "createdAt": "2024-01-01T00:00:00.000Z"
      },
      {
        "id": "clx102",
        "type": "WITHDRAWAL",
        "amount": -100000,
        "description": "Withdrawal approved",
        "relatedCampaignId": null,
        "relatedTaskId": null,
        "performedByUser": {
          "id": "clx111",
          "name": "Admin User",
          "email": "admin@example.com"
        },
        "createdAt": "2024-01-01T00:00:00.000Z"
      }
    ],
    "meta": {
      "total": 2,
      "page": 1,
      "limit": 20,
      "totalPages": 1
    }
  }
}
```

**Error Responses:**
- `403 Forbidden`: Not a CREATOR user
- `404 Not Found`: Creator profile not found

---

### POST `/wallet/creator/withdrawals`
**Requires Authentication (CREATOR role)**

Request withdrawal.

**Request Body:**
```json
{
  "amount": 100000
}
```

**Required Fields:**
- `amount` (number, minimum: 50000, maximum: wallet balance, in Rupiah)

**Response (201 Created):**
```json
{
  "id": "clx103",
  "creatorId": "clx666",
  "amount": 100000,
  "status": "PENDING",
  "createdAt": "2024-01-01T00:00:00.000Z"
}
```

**Error Responses:**
- `400 Bad Request`: Invalid amount or insufficient balance
- `403 Forbidden`: Not a CREATOR user
- `404 Not Found`: Creator profile not found

**Error Code:**
- `INSUFFICIENT_BALANCE`: Creator wallet balance is less than requested amount

---

## Notification Endpoints

### GET `/notifications`
**Requires Authentication**

Get user notifications.

**Query Parameters:**
- `isRead` (optional, boolean): Filter by read status (`true` or `false`)

**Response (200 OK):**
```json
{
  "data": [
    {
      "id": "clx104",
      "type": "CAMPAIGN_APPLIED",
      "title": "New application received",
      "body": "John Creator applied to your campaign: Summer Fashion Collection Campaign",
      "isRead": false,
      "data": {
        "campaignId": "clx222",
        "applicationId": "clx444",
        "targetUrl": "/brand/campaigns/clx222/applicants"
      },
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
  ],
  "total": 1,
  "unreadCount": 1
}
```

**Error Responses:**
- `401 Unauthorized`: Invalid or missing token

---

### POST `/notifications/:id/read`
**Requires Authentication**

Mark notification as read.

**Path Parameters:**
- `id` (string): Notification ID

**Response (200 OK):**
```json
{
  "id": "clx104",
  "isRead": true,
  "message": "Notification marked as read"
}
```

**Error Responses:**
- `401 Unauthorized`: Invalid or missing token
- `404 Not Found`: Notification not found

---

### POST `/notifications/read-all`
**Requires Authentication**

Mark all notifications as read.

**Response (200 OK):**
```json
{
  "message": "All notifications marked as read",
  "updatedCount": 5
}
```

**Error Responses:**
- `401 Unauthorized`: Invalid or missing token

---

## Admin Endpoints

All admin endpoints require **ADMIN** role authentication.

### GET `/admin/topups`
**Requires Authentication (ADMIN role)**

Get top-up requests.

**Query Parameters:**
- `status` (optional): Filter by status (`PENDING`, `APPROVED`, `REJECTED`)
- `page` (optional, default: 1): Page number
- `limit` (optional, default: 20): Items per page

**Response (200 OK):**
```json
{
  "data": [
    {
      "id": "clx777",
      "brandId": "clx9876543210",
      "brand": {
        "name": "My Awesome Brand",
        "email": "brand@example.com"
      },
      "amount": 1000000,
      "status": "PENDING",
      "proofImageUrl": "https://example.com/proof.jpg",
      "createdAt": "2024-01-01T00:00:00.000Z",
      "processedAt": null,
      "processedBy": null,
      "rejectionReason": null
    }
  ],
  "total": 1,
  "page": 1,
  "limit": 20
}
```

**Error Responses:**
- `403 Forbidden`: Not an ADMIN user

---

### POST `/admin/topups/:id/approve`
**Requires Authentication (ADMIN role)**

Approve top-up request. Increases brand wallet balance.

**Path Parameters:**
- `id` (string): Top-up request ID

**Headers:**
- `Idempotency-Key` (optional): UUID for idempotent requests
- `X-Request-Id` (optional): Request ID for tracking

**Response (200 OK):**
```json
{
  "id": "clx777",
  "status": "APPROVED",
  "processedAt": "2024-01-01T00:00:00.000Z",
  "processedBy": "clx111",
  "message": "Top-up request approved successfully"
}
```

**Error Responses:**
- `400 Bad Request`: Cannot approve top-up with current status
- `403 Forbidden`: Not an ADMIN user
- `404 Not Found`: Top-up request not found

---

### POST `/admin/topups/:id/reject`
**Requires Authentication (ADMIN role)**

Reject top-up request.

**Path Parameters:**
- `id` (string): Top-up request ID

**Request Body:**
```json
{
  "reason": "Proof of payment is unclear"
}
```

**Required Fields:**
- `reason` (string)

**Response (200 OK):**
```json
{
  "id": "clx777",
  "status": "REJECTED",
  "rejectionReason": "Proof of payment is unclear",
  "processedAt": "2024-01-01T00:00:00.000Z",
  "processedBy": "clx111",
  "message": "Top-up request rejected successfully"
}
```

**Error Responses:**
- `400 Bad Request`: Cannot reject top-up with current status
- `403 Forbidden`: Not an ADMIN user
- `404 Not Found`: Top-up request not found

---

### GET `/admin/withdrawals`
**Requires Authentication (ADMIN role)**

Get withdrawal requests.

**Query Parameters:**
- `status` (optional): Filter by status (`PENDING`, `APPROVED`, `REJECTED`)
- `page` (optional, default: 1): Page number
- `limit` (optional, default: 20): Items per page

**Response (200 OK):**
```json
{
  "data": [
    {
      "id": "clx103",
      "creatorId": "clx666",
      "creator": {
        "displayName": "John Creator",
        "email": "creator@example.com"
      },
      "amount": 100000,
      "status": "PENDING",
      "bankAccountName": "John Doe",
      "bankAccountNumber": "1234567890",
      "bankName": "Bank BCA",
      "createdAt": "2024-01-01T00:00:00.000Z",
      "processedAt": null,
      "processedBy": null,
      "externalRef": null,
      "rejectionReason": null
    }
  ],
  "total": 1,
  "page": 1,
  "limit": 20
}
```

**Error Responses:**
- `403 Forbidden`: Not an ADMIN user

---

### POST `/admin/withdrawals/:id/approve`
**Requires Authentication (ADMIN role)**

Approve withdrawal request. Decreases creator wallet balance.

**Path Parameters:**
- `id` (string): Withdrawal request ID

**Request Body:**
```json
{
  "externalRef": "TRF123456789" // Optional: Bank transfer reference
}
```

**Optional Fields:**
- `externalRef` (string): External bank transfer reference

**Headers:**
- `Idempotency-Key` (optional): UUID for idempotent requests
- `X-Request-Id` (optional): Request ID for tracking

**Response (200 OK):**
```json
{
  "id": "clx103",
  "status": "APPROVED",
  "externalRef": "TRF123456789",
  "processedAt": "2024-01-01T00:00:00.000Z",
  "processedBy": "clx111",
  "message": "Withdrawal request approved successfully"
}
```

**Error Responses:**
- `400 Bad Request`: Cannot approve withdrawal with current status
- `403 Forbidden`: Not an ADMIN user
- `404 Not Found`: Withdrawal request not found

---

### POST `/admin/withdrawals/:id/reject`
**Requires Authentication (ADMIN role)**

Reject withdrawal request.

**Path Parameters:**
- `id` (string): Withdrawal request ID

**Request Body:**
```json
{
  "reason": "Bank account details do not match"
}
```

**Required Fields:**
- `reason` (string)

**Response (200 OK):**
```json
{
  "id": "clx103",
  "status": "REJECTED",
  "rejectionReason": "Bank account details do not match",
  "processedAt": "2024-01-01T00:00:00.000Z",
  "processedBy": "clx111",
  "message": "Withdrawal request rejected successfully"
}
```

**Error Responses:**
- `400 Bad Request`: Cannot reject withdrawal with current status
- `403 Forbidden`: Not an ADMIN user
- `404 Not Found`: Withdrawal request not found

---

### GET `/admin/brands`
**Requires Authentication (ADMIN role)**

Get brands.

**Query Parameters:**
- `verifyStatus` (optional): Filter by verification status (`UNVERIFIED`, `VERIFIED`)
- `search` (optional): Search by brand name or email
- `page` (optional, default: 1): Page number
- `limit` (optional, default: 20): Items per page

**Response (200 OK):**
```json
{
  "data": [
    {
      "id": "clx9876543210",
      "name": "My Awesome Brand",
      "user": {
        "email": "brand@example.com"
      },
      "verifyStatus": "UNVERIFIED",
      "city": "Jakarta",
      "province": "DKI Jakarta",
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
  ],
  "total": 1,
  "page": 1,
  "limit": 20
}
```

**Error Responses:**
- `403 Forbidden`: Not an ADMIN user

---

### GET `/admin/brands/:id`
**Requires Authentication (ADMIN role)**

Get brand detail (for admin verification).

**Path Parameters:**
- `id` (string): Brand ID

**Response (200 OK):**
```json
{
  "id": "clx9876543210",
  "name": "My Awesome Brand",
  "brandType": "BRAND",
  "logoUrl": "https://example.com/logo.png",
  "description": "We sell amazing products",
  "category": "Fashion",
  "city": "Jakarta",
  "province": "DKI Jakarta",
  "verifyStatus": "UNVERIFIED",
  "verifyRejectedReason": null,
  "verificationDocumentUrl": "https://example.com/verification-doc.pdf",
  "verificationNotes": "Additional notes",
  "channels": [
    {
      "type": "SHOPEE",
      "url": "https://shopee.co.id/brand-name"
    }
  ],
  "wallet": {
    "availableBalance": 500000,
    "lockedBalance": 500000
  },
  "createdAt": "2024-01-01T00:00:00.000Z"
}
```

**Error Responses:**
- `403 Forbidden`: Not an ADMIN user
- `404 Not Found`: Brand not found

---

### POST `/admin/brands/:id/verify`
**Requires Authentication (ADMIN role)**

Verify or reject brand.

**Path Parameters:**
- `id` (string): Brand ID

**Request Body:**
```json
{
  "verifyStatus": "VERIFIED", // or "UNVERIFIED"
  "rejectReason": "Brand verification documents are incomplete" // Required if verifyStatus is UNVERIFIED
}
```

**Required Fields:**
- `verifyStatus` (enum: `UNVERIFIED`, `VERIFIED`)

**Optional Fields:**
- `rejectReason` (string, recommended if rejecting)

**Response (200 OK):**
```json
{
  "id": "clx9876543210",
  "verifyStatus": "VERIFIED",
  "rejectReason": null,
  "message": "Brand verification status updated successfully"
}
```

**Error Responses:**
- `403 Forbidden`: Not an ADMIN user
- `404 Not Found`: Brand not found

---

### GET `/admin/creators`
**Requires Authentication (ADMIN role)**

Get creators.

**Query Parameters:**
- `verifyStatus` (optional): Filter by verification status (`UNVERIFIED`, `SOCIAL_VERIFIED`, `KYC_VERIFIED`)
- `search` (optional): Search by creator name or email
- `page` (optional, default: 1): Page number
- `limit` (optional, default: 20): Items per page

**Response (200 OK):**
```json
{
  "data": [
    {
      "id": "clx666",
      "displayName": "John Creator",
      "user": {
        "email": "creator@example.com"
      },
      "verifyStatus": "UNVERIFIED",
      "city": "Jakarta",
      "province": "DKI Jakarta",
      "mainNiche": "Fashion",
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
  ],
  "total": 1,
  "page": 1,
  "limit": 20
}
```

**Error Responses:**
- `403 Forbidden`: Not an ADMIN user

---

### POST `/admin/users/:id/suspend`
**Requires Authentication (ADMIN role)**

Suspend or unsuspend user.

**Path Parameters:**
- `id` (string): User ID

**Request Body:**
```json
{
  "isSuspended": true,
  "reason": "Violation of terms of service"
}
```

**Required Fields:**
- `isSuspended` (boolean)

**Optional Fields:**
- `reason` (string)

**Response (200 OK):**
```json
{
  "id": "clx1234567890",
  "isSuspended": true,
  "message": "User suspension status updated successfully"
}
```

**Error Responses:**
- `400 Bad Request`: Cannot suspend admin users
- `403 Forbidden`: Not an ADMIN user
- `404 Not Found`: User not found

---

### GET `/admin/campaigns`
**Requires Authentication (ADMIN role)**

Get campaigns (read-only monitoring).

**Query Parameters:**
- `status` (optional): Filter by status (`DRAFT`, `OPEN`, `SELECTION`, `ONGOING`, `COMPLETED`)
- `brandId` (optional): Filter by brand ID
- `page` (optional, default: 1): Page number
- `limit` (optional, default: 20): Items per page

**Response (200 OK):**
```json
{
  "data": [
    {
      "id": "clx222",
      "title": "Summer Fashion Collection Campaign",
      "status": "OPEN",
      "brand": {
        "name": "My Awesome Brand"
      },
      "applyStartDate": "2024-06-01T00:00:00Z",
      "applyEndDate": "2024-06-15T23:59:59Z",
      "slots": 10,
      "filledSlots": 3,
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
  ],
  "total": 1,
  "page": 1,
  "limit": 20
}
```

**Error Responses:**
- `403 Forbidden`: Not an ADMIN user

---

### GET `/admin/logs/wallet`
**Requires Authentication (ADMIN role)**

Get wallet transaction logs (combined Brand and Creator transactions).

**Query Parameters:**
- `type` (required): Wallet type (`brand`, `creator`, or `all`)
- `page` (required): Page number
- `limit` (required): Items per page
- `fromDate` (optional): Start date filter (ISO date string)
- `toDate` (optional): End date filter (ISO date string)
- `transactionType` (optional): Filter by transaction type

**Response (200 OK):**
```json
{
  "data": [
    {
      "id": "clx888",
      "walletType": "BRAND",
      "ownerId": "clx9876543210",
      "ownerName": "My Awesome Brand",
      "type": "TOP_UP",
      "amount": 1000000,
      "description": "Top-up approved",
      "relatedCampaignId": null,
      "externalRef": null,
      "createdAt": "2024-01-01T00:00:00.000Z"
    },
    {
      "id": "clx101",
      "walletType": "CREATOR",
      "ownerId": "clx666",
      "ownerName": "John Creator",
      "type": "CAMPAIGN_REWARD",
      "amount": 50000,
      "description": "Campaign: Summer Fashion Collection Campaign",
      "relatedCampaignId": "clx222",
      "externalRef": null,
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
  ],
  "total": 2,
  "page": 1,
  "limit": 20
}
```

**Error Responses:**
- `403 Forbidden`: Not an ADMIN user

---

## Common Data Types

### Campaign Status
- `DRAFT`: Campaign is being created/edited
- `OPEN`: Campaign is published and accepting applications
- `SELECTION`: Campaign is selecting applicants
- `ONGOING`: Campaign is active with accepted creators
- `COMPLETED`: Campaign is finished

### Application Status
- `APPLIED`: Creator has applied
- `ACCEPTED`: Brand has accepted the application
- `REJECTED`: Brand has rejected the application
- `WAITLISTED`: Creator is on waitlist
- `CANCELED_BY_CREATOR`: Creator canceled application
- `CANCELED_BY_BRAND`: Brand canceled application

### Task Status
- `PENDING`: Task is assigned but not started
- `DRAFT_SUBMITTED`: Creator submitted draft for review
- `DRAFT_APPROVED`: Brand approved draft
- `DRAFT_REVISION_REQUESTED`: Brand requested draft revision
- `LIVE_SUBMITTED`: Creator submitted live content
- `LIVE_APPROVED`: Brand approved live content (payment triggered)
- `LIVE_REJECTED`: Brand rejected live content
- `LIVE_REVISION_REQUESTED`: Brand requested live content revision

### Verification Status
**Brand:**
- `UNVERIFIED`: Not verified
- `VERIFIED`: Verified by admin

**Creator:**
- `UNVERIFIED`: Not verified
- `SOCIAL_VERIFIED`: Social media verified
- `KYC_VERIFIED`: Full KYC verified

### Transaction Types
**Brand Wallet:**
- `TOP_UP`: Top-up approved
- `LOCK_FUNDS`: Funds locked for campaign
- `UNLOCK_FUNDS`: Funds unlocked (campaign completed/canceled)
- `PAYOUT_TO_CREATOR`: Payment to creator
- `ADJUSTMENT`: Manual adjustment

**Creator Wallet:**
- `CAMPAIGN_REWARD`: Payment from campaign
- `CASHBACK`: Cashback reward
- `BONUS`: Bonus payment
- `WITHDRAWAL`: Withdrawal approved
- `ADJUSTMENT`: Manual adjustment

### Request Status
**Top-up/Withdrawal:**
- `PENDING`: Awaiting admin approval
- `APPROVED`: Approved by admin
- `REJECTED`: Rejected by admin

---

## Error Responses

All error responses follow this format:

```json
{
  "statusCode": 400,
  "message": "Error message here",
  "error": "Bad Request"
}
```

### Common HTTP Status Codes

- `200 OK`: Request successful
- `201 Created`: Resource created successfully
- `400 Bad Request`: Invalid request data
- `401 Unauthorized`: Missing or invalid authentication token
- `403 Forbidden`: User doesn't have required role/permission
- `404 Not Found`: Resource not found
- `409 Conflict`: Resource already exists (e.g., email already registered)
- `500 Internal Server Error`: Server error

### Error Codes

Some endpoints return specific error codes in the response:

- `INSUFFICIENT_BALANCE`: Wallet balance is insufficient
- `INSUFFICIENT_LOCKED_FUNDS`: Brand doesn't have enough locked funds

**Example Error Response:**
```json
{
  "statusCode": 400,
  "message": "Insufficient balance",
  "error": "Bad Request",
  "code": "INSUFFICIENT_BALANCE"
}
```

---

## Pagination

Most list endpoints support pagination:

**Query Parameters:**
- `page` (number, default: 1): Page number (starts from 1)
- `limit` (number, default: 20): Items per page

**Response Format:**
```json
{
  "data": [...],
  "total": 100,
  "page": 1,
  "limit": 20,
  "totalPages": 5
}
```

---

## Idempotency

Some endpoints support idempotency to prevent duplicate operations:

**Headers:**
- `Idempotency-Key` (UUID): Unique key for the operation

**Endpoints with Idempotency:**
- `POST /campaigns/:id/publish`
- `POST /tasks/:id/review-live`
- `POST /admin/topups/:id/approve`
- `POST /admin/withdrawals/:id/approve`

If the same `Idempotency-Key` is used within a time window, the same response is returned without re-executing the operation.

---

## Rate Limiting

Currently, rate limiting is not implemented. Consider implementing in production.

---

## CORS

CORS is configured to allow requests from the frontend URL specified in `FRONTEND_URL` environment variable.

---

## Swagger Documentation

Interactive API documentation is available at:
- **Development**: `http://localhost:4000/api/docs`
- Swagger UI provides:
  - All endpoints with request/response schemas
  - Try-it-out functionality
  - Authentication testing

---

## Notes

1. **Date Formats**: All dates are in ISO 8601 format (e.g., `2024-01-01T00:00:00.000Z`)
2. **Currency**: All amounts are in Indonesian Rupiah (IDR)
3. **File Uploads**: Currently, file URLs are expected. File upload functionality may be added in the future.
4. **Authentication**: JWT tokens expire after 7 days (configurable)
5. **Role-based Access**: Most endpoints require specific roles (BRAND, CREATOR, or ADMIN)

### Potentially Missing Endpoints

The following endpoints may be needed by the frontend but are not currently implemented:

1. **GET `/wallet/brand/topups`** - Get brand's top-up requests list
   - Currently, brands can only create top-up requests
   - May need to add this endpoint to view request history

2. **GET `/wallet/creator/withdrawals`** - Get creator's withdrawal requests list
   - Currently, creators can only create withdrawal requests
   - May need to add this endpoint to view request history

3. **GET `/wallet/brand/summary`** - Get brand wallet summary (availableBalance, lockedBalance)
   - Currently, this data is available in `GET /brands/me`
   - May need a dedicated endpoint for consistency

4. **GET `/admin/summary`** - Get admin dashboard summary
   - Frontend expects: `pendingBrandVerifications`, `pendingTopups`, `pendingWithdrawals`, `totalLockedFunds`, `recentTopups`, `recentWithdrawals`
   - May need to implement this endpoint

5. **GET `/admin/brands/:id`** - Get brand detail for admin
   - May need to add this endpoint for admin brand detail page

6. **GET `/tasks/:id`** - Get task detail
   - May be needed for task review drawer

7. **GET `/creators/:id/public`** - Get creator public profile
   - Needed for brand to view creator profile in applicants tab

**Note:** Some of these endpoints may be implemented but not documented in the OpenAPI spec, or the frontend may be using alternative endpoints. Please verify with the actual backend implementation.

---

## Support

For API support or questions, please contact the development team.

---

**Last Updated:** 2024-01-01  
**API Version:** 1.0

