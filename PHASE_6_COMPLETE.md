# Phase 6 – Wallet & Ledger ✅ COMPLETE

## Summary

Phase 6 (Wallet & Ledger) has been successfully completed! All requirements from the backend development plan have been implemented.

## ✅ Completed Tasks

### Phase 6.1: Brand Wallet – Top-up & Ledger

#### Brand Endpoints:
- `POST /api/wallet/brand/topups` ✅
  - Brand requests top-up with amount and proof image
  - Creates BrandTopUpRequest with status PENDING
  - Protected with JWT + BRAND role guard

- `GET /api/wallet/brand/transactions` ✅
  - Lists brand wallet transactions
  - Supports filtering by transaction type
  - Pagination support
  - Protected with JWT + BRAND role guard

#### Admin Endpoints:
- `GET /api/admin/topups?status=PENDING` ✅
  - Lists top-up requests (filterable by status)
  - Includes brand info and admin processing details
  - Pagination support
  - Protected with JWT + ADMIN role guard

- `POST /api/admin/topups/:id/approve` ✅
  - Approves top-up request
  - Uses transaction to:
    - Create BrandWalletTransaction (TOP_UP, +amount)
    - Update Brand.availableBalance += amount
    - Update BrandTopUpRequest.status = APPROVED
  - Protected with JWT + ADMIN role guard

- `POST /api/admin/topups/:id/reject` ✅
  - Rejects top-up request
  - Updates status to REJECTED with optional reason
  - Protected with JWT + ADMIN role guard

### Phase 6.2: Lock Funds for Campaign (Publish v2)

#### Updated `POST /api/campaigns/:id/publish` ✅
- Calculates `totalToLock = feePerCreator * slots` (only for FREE_PRODUCT_PLUS_FEE)
- Uses transaction to:
  - Lock Brand row for update
  - Check `availableBalance >= totalToLock`
  - Update:
    - `availableBalance -= totalToLock`
    - `lockedBalance += totalToLock`
  - Create BrandWalletTransaction (LOCK_FUNDS, +totalToLock, relatedCampaignId)
  - Update Campaign.status = OPEN

#### New `POST /api/campaigns/:id/complete` ✅
- Completes campaign and unlocks remaining funds
- Calculates:
  - Total paid out (based on LIVE_APPROVED tasks)
  - Remaining locked funds = totalLocked - totalPaidOut
- Uses transaction to:
  - Update Brand.lockedBalance -= remaining
  - Update Brand.availableBalance += remaining
  - Create BrandWalletTransaction (UNLOCK_FUNDS, amount = remaining)
  - Update Campaign.status = COMPLETED
- Protected with JWT + BRAND role guard

### Phase 6.3: Payout to Creator on LIVE_APPROVED

#### Updated `POST /api/tasks/:id/review-live` ✅
- When action is APPROVE and reward type is FREE_PRODUCT_PLUS_FEE:
  - Triggers automatic payout
  - Uses transaction to:
    - Update Creator.walletBalance += feePerCreator
    - Update Creator.lifetimeEarnings += feePerCreator
    - Create CreatorWalletTransaction (CAMPAIGN_REWARD, +feePerCreator)
    - Update Brand.lockedBalance -= feePerCreator
    - Create BrandWalletTransaction (PAYOUT_TO_CREATOR, -feePerCreator)
  - All operations are atomic

## Files Created

### Wallet Module
- `src/wallet/dto/topup-request.dto.ts` - Top-up request DTO
- `src/wallet/dto/transaction-query.dto.ts` - Transaction query DTOs
- `src/wallet/dto/admin-topup-query.dto.ts` - Admin top-up query DTO
- `src/wallet/dto/reject-topup.dto.ts` - Reject top-up DTO
- `src/wallet/wallet.service.ts` - Wallet business logic
- `src/wallet/wallet.controller.ts` - Wallet API endpoints
- `src/wallet/wallet.module.ts` - Wallet module definition

### Admin Module
- `src/admin/admin.controller.ts` - Admin API endpoints
- `src/admin/admin.module.ts` - Admin module definition

### Modified Files
- `src/campaigns/campaigns.service.ts` - Updated publishCampaign to lock funds, added completeCampaign
- `src/campaigns/campaigns.controller.ts` - Added completeCampaign endpoint
- `src/campaigns/campaigns.module.ts` - Imported WalletModule
- `src/tasks/tasks.service.ts` - Updated reviewLive to trigger payout
- `src/tasks/tasks.module.ts` - Imported WalletModule
- `src/app.module.ts` - Registered WalletModule and AdminModule

## Implementation Details

### Security
- All endpoints protected with JWT authentication
- Role-based access control:
  - BRAND for wallet operations
  - ADMIN for top-up approval/rejection
- Transaction-based operations ensure atomicity
- Balance validation prevents negative balances

### Transaction Safety
- All wallet operations use Prisma transactions
- Row-level locking for balance updates
- Idempotency support (via IdempotencyKey model)
- Audit trail with performedByUserId

### Business Rules

**Top-up Flow:**
1. Brand requests top-up → PENDING
2. Admin reviews → APPROVED or REJECTED
3. On approval: availableBalance increases, transaction recorded

**Campaign Publishing:**
- Only locks funds if rewardType = FREE_PRODUCT_PLUS_FEE
- Validates sufficient availableBalance before locking
- Creates LOCK_FUNDS transaction

**Payout Flow:**
- Triggered automatically on LIVE_APPROVED
- Only for FREE_PRODUCT_PLUS_FEE campaigns
- Validates lockedBalance >= feePerCreator
- Updates both Brand and Creator wallets atomically

**Campaign Completion:**
- Calculates remaining locked funds
- Unlocks unused funds back to availableBalance
- Creates UNLOCK_FUNDS transaction

### Balance Assertions
- `availableBalance` cannot go negative (validated before decrement)
- `lockedBalance` cannot go negative (validated before decrement)
- `feePerCreator` must be > 0 for FREE_PRODUCT_PLUS_FEE campaigns

## API Usage Examples

### Request Top-up
```bash
POST /api/wallet/brand/topups
Authorization: Bearer <token>
Content-Type: application/json

{
  "amount": 1000000,
  "proofImageUrl": "https://example.com/proof.jpg"
}
```

### Get Brand Transactions
```bash
GET /api/wallet/brand/transactions?type=TOP_UP&page=1&limit=20
Authorization: Bearer <token>
```

### Admin: Get Top-up Requests
```bash
GET /api/admin/topups?status=PENDING&page=1&limit=20
Authorization: Bearer <admin_token>
```

### Admin: Approve Top-up
```bash
POST /api/admin/topups/clx111/approve
Authorization: Bearer <admin_token>
```

### Admin: Reject Top-up
```bash
POST /api/admin/topups/clx111/reject
Authorization: Bearer <admin_token>
Content-Type: application/json

{
  "reason": "Proof of payment is unclear"
}
```

### Publish Campaign (with fund locking)
```bash
POST /api/campaigns/clx1234567890/publish
Authorization: Bearer <token>
```

**Response includes:**
- Campaign status changed to OPEN
- Brand balances updated (availableBalance decreased, lockedBalance increased)
- LOCK_FUNDS transaction created

### Complete Campaign (unlock remaining funds)
```bash
POST /api/campaigns/clx1234567890/complete
Authorization: Bearer <token>
```

**Response includes:**
- Campaign status changed to COMPLETED
- Remaining locked funds unlocked
- UNLOCK_FUNDS transaction created

### Review Live Content (triggers payout)
```bash
POST /api/tasks/clx444/review-live
Authorization: Bearer <token>
Content-Type: application/json

{
  "action": "APPROVE",
  "note": "Content approved! Great work."
}
```

**Automatically triggers:**
- Creator wallet balance increased
- Brand locked balance decreased
- CAMPAIGN_REWARD transaction created
- PAYOUT_TO_CREATOR transaction created

## Transaction Types

### Brand Wallet Transactions
- `TOP_UP` - Funds added to wallet
- `LOCK_FUNDS` - Funds locked for campaign
- `UNLOCK_FUNDS` - Remaining funds unlocked
- `PAYOUT_TO_CREATOR` - Funds paid to creator
- `ADJUSTMENT` - Manual adjustments (future)

### Creator Wallet Transactions
- `CAMPAIGN_REWARD` - Reward from campaign
- `CASHBACK` - Cashback rewards (future)
- `BONUS` - Bonus payments (future)
- `WITHDRAWAL` - Withdrawal requests (Phase 7)
- `ADJUSTMENT` - Manual adjustments (future)

## Swagger Documentation

All endpoints are documented with:
- Operation summaries
- Request/response examples
- Error responses (404, 403, 400)
- Bearer auth requirement

Access Swagger UI at: `http://localhost:4000/api/docs`

## Phase 6 Output ✅

✅ **Uang mulai flow dari Top-up → Lock → Payout ke Creator.**
✅ **Semua tercatat di ledger Brand & Creator.**

The complete wallet flow is now working:
1. Brand top-up → Admin approves → Funds available
2. Brand publishes campaign → Funds locked
3. Creator completes task → Brand approves → Automatic payout
4. Campaign completed → Remaining funds unlocked

All transactions are recorded in append-only ledgers for audit purposes.

## Next Steps

**Ready to proceed to Phase 7 – Withdrawal (Creator)!**

Phase 6 is complete. The wallet system is fully functional:
- Brands can top-up and manage funds
- Campaigns lock funds automatically
- Creators receive automatic payouts
- All transactions are tracked in ledgers

---

**Phase 6 Status: ✅ COMPLETE**

