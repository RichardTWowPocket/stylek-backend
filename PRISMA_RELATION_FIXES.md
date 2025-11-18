# Prisma Schema Relation Fixes

## Problem Explanation

Prisma requires **bidirectional relations** - when you define a relation field on one model, you must also define the opposite relation field on the related model. The errors occurred because:

1. **Creator.tasks** → `CreatorTask` model didn't have a `creator` field pointing back
2. **CreatorTask.reviewedByBrandUser** → `User` model didn't have a corresponding relation field
3. **BrandTopUpRequest.processedByAdmin** → `User` model didn't have a corresponding relation field  
4. **WithdrawalRequest.processedByAdmin** → `User` model didn't have a corresponding relation field

## Fixes Applied

### 1. Fixed Creator → CreatorTask Relation

**Added to `CreatorTask` model:**
```prisma
creatorId String
creator   Creator @relation(fields: [creatorId], references: [id])
```

**Added index:**
```prisma
@@index([creatorId])
```

**Note:** While `CreatorTask` can be accessed through `CampaignApplication.creator`, adding a direct `creatorId` field makes queries more efficient and allows the `Creator.tasks` relation to work properly.

### 2. Fixed CreatorTask → User (Reviewed Tasks) Relation

**Added to `User` model:**
```prisma
reviewedTasks CreatorTask[] @relation("ReviewedTasks")
```

**Updated `CreatorTask.reviewedByBrandUser`:**
```prisma
reviewedByBrandUser User? @relation("ReviewedTasks", fields: [reviewedByBrandUserId], references: [id])
```

### 3. Fixed BrandTopUpRequest → User (Processed Top-ups) Relation

**Added to `User` model:**
```prisma
processedTopUps BrandTopUpRequest[] @relation("ProcessedTopUps")
```

**Updated `BrandTopUpRequest.processedByAdmin`:**
```prisma
processedByAdmin User? @relation("ProcessedTopUps", fields: [processedByAdminId], references: [id])
```

### 4. Fixed WithdrawalRequest → User (Processed Withdrawals) Relation

**Added to `User` model:**
```prisma
processedWithdrawals WithdrawalRequest[] @relation("ProcessedWithdrawals")
```

**Updated `WithdrawalRequest.processedByAdmin`:**
```prisma
processedByAdmin User? @relation("ProcessedWithdrawals", fields: [processedByAdminId], references: [id])
```

## Updated User Model

```prisma
model User {
  // ... existing fields ...
  
  notifications           Notification[]
  performedBrandTxs       BrandWalletTransaction[]   @relation("BrandTxPerformedBy")
  performedCreatorTxs     CreatorWalletTransaction[] @relation("CreatorTxPerformedBy")
  reviewedTasks           CreatorTask[]               @relation("ReviewedTasks")
  processedTopUps         BrandTopUpRequest[]        @relation("ProcessedTopUps")
  processedWithdrawals     WithdrawalRequest[]        @relation("ProcessedWithdrawals")
}
```

## Next Steps

1. **Run the migration:**
   ```bash
   npm run prisma:migrate
   # Or with a name:
   npx prisma migrate dev --name fix_relations
   ```

2. **Note:** When creating `CreatorTask` records, you'll need to populate the `creatorId` field. This can be derived from `CampaignApplication.creatorId`:
   ```typescript
   // Example: When creating a task from an application
   const application = await prisma.campaignApplication.findUnique({
     where: { id: applicationId },
     include: { creator: true }
   });
   
   await prisma.creatorTask.create({
     data: {
       applicationId: application.id,
       creatorId: application.creatorId, // Populate from application
       // ... other fields
     }
   });
   ```

## Verification

The schema is now valid. You can verify by running:
```bash
npx prisma format
npx prisma validate  # (requires DATABASE_URL to be set)
```

All relation errors should now be resolved! ✅

