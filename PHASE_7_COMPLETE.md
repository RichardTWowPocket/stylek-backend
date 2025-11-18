# Phase 7 – Withdrawal (Creator) ✅ COMPLETE

## Summary

Phase 7 (Withdrawal) has been successfully completed! All requirements from the backend development plan have been implemented.

## ✅ Completed Tasks

### Creator Endpoints

#### 1. `GET /api/wallet/creator` ✅
- Returns creator wallet information:
  - `balance` - Current wallet balance
  - `pendingEarnings` - Pending earnings
  - `lifetimeEarnings` - Total lifetime earnings
  - `transactions` - List of wallet transactions (paginated)
- Supports filtering by transaction type
- Pagination support
- Protected with JWT + CREATOR role guard

#### 2. `POST /api/wallet/creator/withdrawals` ✅
- Creator requests withdrawal
- Validates:
  - `amount >= min_withdraw` (50,000 Rupiah)
  - `amount <= walletBalance`
  - Creator has bank account information
- Creates WithdrawalRequest with status PENDING
- Uses creator's bank info from profile
- Protected with JWT + CREATOR role guard

### Admin Endpoints

#### 3. `GET /api/admin/withdrawals?status=PENDING` ✅
- Lists withdrawal requests (filterable by status)
- Includes creator info and admin processing details
- Pagination support
- Protected with JWT + ADMIN role guard

#### 4. `POST /api/admin/withdrawals/:id/approve` ✅
- Approves withdrawal request
- Uses transaction to:
  - Update Creator.walletBalance -= amount
  - Create CreatorWalletTransaction (WITHDRAWAL, -amount)
  - Update WithdrawalRequest.status = APPROVED
  - Set processedByAdminId and processedAt
  - Set externalRef (optional bank reference)
- Validates creator balance before approval
- Protected with JWT + ADMIN role guard

#### 5. `POST /api/admin/withdrawals/:id/reject` ✅
- Rejects withdrawal request
- Updates status to REJECTED with optional reason
- Sets processedByAdminId and processedAt
- Protected with JWT + ADMIN role guard

## Files Created

### DTOs
- `src/wallet/dto/withdrawal-request.dto.ts` - Withdrawal request DTO
- `src/wallet/dto/admin-withdrawal-query.dto.ts` - Admin withdrawal query DTO
- `src/wallet/dto/reject-withdrawal.dto.ts` - Reject withdrawal DTO

### Modified Files
- `src/wallet/wallet.service.ts` - Added withdrawal methods
- `src/wallet/wallet.controller.ts` - Added creator wallet endpoints
- `src/admin/admin.controller.ts` - Added withdrawal admin endpoints

## Implementation Details

### Security
- All endpoints protected with JWT authentication
- Role-based access control:
  - CREATOR for wallet and withdrawal requests
  - ADMIN for withdrawal approval/rejection
- Transaction-based operations ensure atomicity
- Balance validation prevents negative balances

### Validation & Business Rules

**Withdrawal Request:**
- Minimum withdrawal: 50,000 Rupiah
- Amount cannot exceed walletBalance
- Creator must have bank account information
- Bank info is taken from creator profile

**Withdrawal Approval:**
- Only PENDING requests can be approved
- Validates creator balance before deducting
- Creates WITHDRAWAL transaction (negative amount)
- Records externalRef for bank transfer reference

**Withdrawal Rejection:**
- Only PENDING requests can be rejected
- Optional rejection reason stored in meta field
- Balance remains unchanged

### Transaction Safety
- All withdrawal operations use Prisma transactions
- Row-level locking for balance updates
- Atomic operations prevent race conditions
- Full audit trail with performedByUserId

## API Usage Examples

### Get Creator Wallet
```bash
GET /api/wallet/creator?type=CAMPAIGN_REWARD&page=1&limit=20
Authorization: Bearer <token>
```

**Response:**
```json
{
  "balance": 500000,
  "pendingEarnings": 0,
  "lifetimeEarnings": 1000000,
  "transactions": {
    "data": [
      {
        "id": "clx111",
        "type": "CAMPAIGN_REWARD",
        "amount": 50000,
        "description": "Campaign reward",
        "relatedCampaignId": "clx123",
        "relatedTaskId": "clx444",
        "createdAt": "2024-01-01T00:00:00Z"
      }
    ],
    "meta": {
      "total": 10,
      "page": 1,
      "limit": 20,
      "totalPages": 1
    }
  }
}
```

### Request Withdrawal
```bash
POST /api/wallet/creator/withdrawals
Authorization: Bearer <token>
Content-Type: application/json

{
  "amount": 100000
}
```

**Response:**
```json
{
  "id": "clx222",
  "creatorId": "clx333",
  "amount": 100000,
  "status": "PENDING",
  "bankAccountName": "John Creator",
  "bankAccountNumber": "1234567890",
  "bankName": "BCA",
  "createdAt": "2024-01-01T00:00:00Z"
}
```

### Admin: Get Withdrawal Requests
```bash
GET /api/admin/withdrawals?status=PENDING&page=1&limit=20
Authorization: Bearer <admin_token>
```

**Response:**
```json
{
  "data": [
    {
      "id": "clx222",
      "creatorId": "clx333",
      "amount": 100000,
      "status": "PENDING",
      "bankAccountName": "John Creator",
      "bankAccountNumber": "1234567890",
      "bankName": "BCA",
      "creator": {
        "id": "clx333",
        "displayName": "John Creator",
        "user": {
          "id": "clx444",
          "name": "John Creator",
          "email": "creator@example.com"
        }
      },
      "processedByAdmin": null,
      "createdAt": "2024-01-01T00:00:00Z"
    }
  ],
  "meta": {
    "total": 5,
    "page": 1,
    "limit": 20,
    "totalPages": 1
  }
}
```

### Admin: Approve Withdrawal
```bash
POST /api/admin/withdrawals/clx222/approve
Authorization: Bearer <admin_token>
Content-Type: application/json

{
  "externalRef": "TRF123456789"
}
```

**Response:**
```json
{
  "withdrawal": {
    "id": "clx222",
    "status": "APPROVED",
    "processedByAdminId": "clx555",
    "processedAt": "2024-01-01T12:00:00Z",
    "externalRef": "TRF123456789"
  },
  "transaction": {
    "id": "clx666",
    "type": "WITHDRAWAL",
    "amount": -100000,
    "description": "Withdrawal request approved"
  },
  "creator": {
    "id": "clx333",
    "walletBalance": 400000
  }
}
```

### Admin: Reject Withdrawal
```bash
POST /api/admin/withdrawals/clx222/reject
Authorization: Bearer <admin_token>
Content-Type: application/json

{
  "reason": "Bank account details do not match"
}
```

**Response:**
```json
{
  "id": "clx222",
  "status": "REJECTED",
  "processedByAdminId": "clx555",
  "processedAt": "2024-01-01T12:00:00Z",
  "meta": {
    "rejectReason": "Bank account details do not match"
  }
}
```

## Swagger Documentation

All endpoints are documented with:
- Operation summaries
- Request/response examples
- Error responses (404, 403, 400)
- Bearer auth requirement

Access Swagger UI at: `http://localhost:4000/api/docs`

## Phase 7 Output ✅

✅ **Creator bisa cairkan saldo, tercatat dengan benar di ledger.**

The complete withdrawal flow is now working:
1. Creator views wallet balance and transactions
2. Creator requests withdrawal (validates amount and bank info)
3. Admin reviews withdrawal requests
4. Admin approves → Balance deducted, transaction recorded
5. Admin rejects → Status updated, balance unchanged

All withdrawals are tracked in the creator wallet transaction ledger for audit purposes.

## Next Steps

**Ready to proceed to Phase 8 – Admin Panel & Moderation!**

Phase 7 is complete. The withdrawal system is fully functional:
- Creators can view wallet and request withdrawals
- Admins can approve/reject withdrawals
- All transactions are tracked in ledgers
- Balance validation ensures data integrity

---

**Phase 7 Status: ✅ COMPLETE**

