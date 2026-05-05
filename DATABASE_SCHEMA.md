# sPEAKsplit Database Schema

## Architecture Overview

The schema follows a normalized relational model with the following key principles:
- **Expense Tracking**: Flexible splitting model supporting equal, percentage, and exact amount splits
- **Group Isolation**: All expenses exist within groups; users can be in multiple groups
- **Balance Calculation**: Balances are computed on-the-fly from ExpenseSplits to maintain real-time accuracy
- **Audit Trail**: All transactions include timestamps for debugging and reconciliation

---

## Prisma Schema

```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

// ==================== AUTHENTICATION & USERS ====================

model User {
  id                    String    @id @default(cuid())
  email                 String    @unique
  name                  String
  avatar                String?
  
  // OAuth Provider Information
  googleId              String?   @unique
  appleId               String?   @unique
  
  // Timestamps
  createdAt             DateTime  @default(now())
  updatedAt             DateTime  @updatedAt
  deletedAt             DateTime? // Soft delete for audit trail
  
  // Relations
  groupMemberships      GroupMember[]
  friendships           Friendship[]    @relation("user")
  friendsWithMe         Friendship[]    @relation("friend")
  expensesPaidBy        Expense[]
  expenseSplits         ExpenseSplit[]
  remindersCreated      Reminder[]      @relation("creator")
  remindersReceived     Reminder[]      @relation("recipient")
  paymentsInitiated     PaymentTransaction[] @relation("initiator")
  paymentsReceived      PaymentTransaction[] @relation("recipient")
  
  @@index([email])
  @@index([deletedAt])
}

// ==================== FRIENDSHIP MANAGEMENT ====================

model Friendship {
  id          String    @id @default(cuid())
  userId      String
  friendId    String
  status      String    @default("accepted") // "pending", "accepted", "blocked"
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt
  deletedAt   DateTime? // Soft delete for audit trail
  
  user        User      @relation("user", fields: [userId], references: [id], onDelete: Cascade)
  friend      User      @relation("friend", fields: [friendId], references: [id], onDelete: Cascade)
  
  @@unique([userId, friendId])
  @@index([userId])
  @@index([friendId])
  @@index([deletedAt])
}

// ==================== GROUPS & MEMBERSHIPS ====================

model Group {
  id          String    @id @default(cuid())
  name        String
  description String?
  createdBy   String
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt
  deletedAt   DateTime? // Soft delete for audit trail
  
  // Relations
  members     GroupMember[]
  expenses    Expense[]
  
  @@index([createdBy])
  @@index([deletedAt])
}

model GroupMember {
  id        String    @id @default(cuid())
  groupId   String
  userId    String
  role      String    @default("member") // "admin", "member"
  joinedAt  DateTime  @default(now())
  
  group     Group     @relation(fields: [groupId], references: [id], onDelete: Cascade)
  user      User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  
  @@unique([groupId, userId])
  @@index([groupId])
  @@index([userId])
}

// ==================== EXPENSE & SPLITS ====================

model Expense {
  id          String    @id @default(cuid())
  groupId     String
  description String
  category    String?   // "food", "utilities", "entertainment", etc.
  amount      Decimal   @db.Decimal(10, 2)
  paidBy      String
  date        DateTime
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt
  deletedAt   DateTime? // Soft delete for audit trail
  
  // Relations
  group       Group     @relation(fields: [groupId], references: [id], onDelete: Cascade)
  paidByUser  User      @relation(fields: [paidBy], references: [id], onDelete: Restrict)
  splits      ExpenseSplit[]
  
  @@index([groupId])
  @@index([paidBy])
  @@index([date])
  @@index([deletedAt])
}

model ExpenseSplit {
  id          String    @id @default(cuid())
  expenseId   String
  userId      String
  amountOwed  Decimal   @db.Decimal(10, 2)
  splitMethod String    @default("equal") // "equal", "percentage", "exact"
  createdAt   DateTime  @default(now())
  
  expense     Expense   @relation(fields: [expenseId], references: [id], onDelete: Cascade)
  user        User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  
  @@unique([expenseId, userId])
  @@index([expenseId])
  @@index([userId])
}

// ==================== REMINDERS ====================

model Reminder {
  id              String    @id @default(cuid())
  groupId         String?   // Optional: if tied to a specific group
  createdBy       String
  remindingUser   String    // Who to remind
  amount          Decimal   @db.Decimal(10, 2)
  reason          String?   // "Settle up with John", etc.
  reminderDate    DateTime
  recurring       Boolean   @default(false)
  frequency       String?   // "weekly", "monthly", null if non-recurring
  nextReminderAt  DateTime?
  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt
  deletedAt       DateTime? // Soft delete for audit trail
  
  creator         User      @relation("creator", fields: [createdBy], references: [id], onDelete: Cascade)
  recipient       User      @relation("recipient", fields: [remindingUser], references: [id], onDelete: Cascade)
  
  @@index([groupId])
  @@index([remindingUser])
  @@index([reminderDate])
  @@index([deletedAt])
}

// ==================== PAYMENT TRANSACTIONS ====================

model PaymentTransaction {
  id              String    @id @default(cuid())
  groupId         String?   // Optional: tied to a specific group context
  initiatedBy     String    // User who made the payment
  recipientId     String    // User who received the payment
  amount          Decimal   @db.Decimal(10, 2)
  method          String    // "cash", "venmo", "paypal", "bank_transfer", "other"
  description     String?   // Optional note (e.g., "Lunch money")
  status          String    @default("completed") // "pending", "completed", "failed", "refunded"
  transactionDate DateTime  @default(now())
  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt
  deletedAt       DateTime? // Soft delete for audit trail
  
  initiator       User      @relation("initiator", fields: [initiatedBy], references: [id], onDelete: Restrict)
  recipient       User      @relation("recipient", fields: [recipientId], references: [id], onDelete: Restrict)
  
  @@index([groupId])
  @@index([initiatedBy])
  @@index([recipientId])
  @@index([transactionDate])
  @@index([deletedAt])
}
```

---

## Entity Relationship Diagram

```
┌─────────────┐
│    User     │
├─────────────┤
│ id (PK)     │
│ email       │
│ name        │
│ avatar      │
│ googleId    │
│ appleId     │
└──────┬──────┘
       │
       ├──────────────────┼──────────────────┐
       │                  │                  │
       ▼                  ▼                  ▼
┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│ GroupMember  │  │  Friendship  │  │   Expense    │
│ (M2M)        │  │ (Bidirectional)  │(Paid By)   │
└──────┬───────┘  └──────────────┘  └──────┬───────┘
       │                                    │
       ▼                                    ▼
    ┌──────┐                         ┌──────────────┐
    │Group │                         │ExpenseSplit  │
    └──────┘                         │  (Who owes)  │
       │                             └──────┬───────┘
       └─────────────────────────────────────┤
                                             │
                                             ▼
                                        ┌──────────┐
                                        │  User    │
                                        │(Split to)│
                                        └──────────┘
```

---

## Core Relationships Explained

### 1. **User ↔ Group** (Many-to-Many via GroupMember)
- A user can be in multiple groups
- A group has multiple members
- Each membership tracks the role (admin/member) and join date

### 2. **User ↔ User** (Friendship)
- Bidirectional friendship support
- Status field for pending/accepted/blocked relationships
- Used for quick access to frequent collaborators

### 3. **Expense** (Core Transaction)
- Amount: Total expense amount
- PaidBy: Which user paid (foreign key to User)
- GroupId: Which group this expense belongs to
- Date: When the expense was incurred
- Category: Optional categorization for analytics

### 4. **ExpenseSplit** (Debt Calculation)
- Links an Expense to users who owe
- AmountOwed: How much this specific user owes for this expense
- SplitMethod: Metadata about the split type (for UI display)
- **Key Insight**: User A paying $100 for 4 people creates:
  - 1 Expense (amount: $100, paidBy: User A)
  - 3 ExpenseSplits (User B, C, D each owing $25)

### 5. **Reminder**
- CreatedBy: User who set the reminder
- RemindingUser: Who should be reminded
- Recurring: Support for weekly/monthly reminders
- Optional groupId for context

### 6. **PaymentTransaction** (Settlement History)
- InitiatedBy: User who sent the payment
- RecipientId: User who received the payment
- Status: Tracks pending/completed/failed/refunded states
- Method: Records how payment was made (cash, Venmo, PayPal, etc.)
- **Key Insight**: These are actual settlements, separate from ExpenseSplits
  - ExpenseSplit = "You owe me $25"
  - PaymentTransaction = "I paid you $25"
  - When matched, the debt is settled

---

## Balance Calculation Logic

**To get User A's balance with User B in a group**:

```sql
SELECT 
  SUM(CASE WHEN es.userId = 'UserB' AND e.paidBy = 'UserA' THEN es.amountOwed ELSE 0 END) 
    - 
  SUM(CASE WHEN es.userId = 'UserA' AND e.paidBy = 'UserB' THEN es.amountOwed ELSE 0 END)
FROM ExpenseSplit es
JOIN Expense e ON es.expenseId = e.id
WHERE e.groupId = 'GroupId'
  AND ((es.userId IN ('UserA', 'UserB') AND e.paidBy IN ('UserA', 'UserB')))
```

- **Positive result**: User B owes User A
- **Negative result**: User A owes User B
- **Zero**: Settled up

---

## Indexes for Performance

```
User:
  - email (UNIQUE)
  - deletedAt (for soft delete queries)
  
Friendship:
  - (userId, friendId) UNIQUE
  - userId, friendId, deletedAt separately
  
Group:
  - createdBy, deletedAt
  
GroupMember:
  - (groupId, userId) UNIQUE
  - groupId, userId separately
  
Expense:
  - groupId, paidBy, date, deletedAt
  
ExpenseSplit:
  - (expenseId, userId) UNIQUE
  - userId for quick lookups
  
Reminder:
  - reminderDate, remindingUser, deletedAt
  
PaymentTransaction:
  - groupId, initiatedBy, recipientId, transactionDate, deletedAt
```

---

## Migration Path

When moving to production:
1. Create PostgreSQL database
2. Run `prisma migrate dev --name init` to generate migration files
3. All foreign keys use CASCADE for group deletions (best practice)
4. The `onDelete: Restrict` on Expense.paidByUser ensures users can't be deleted if they have expense history

---

## Soft Deletes & Audit Trail Strategy

Every entity includes an optional `deletedAt` field:
- When `deletedAt IS NULL`: Record is active
- When `deletedAt IS NOT NULL`: Record is logically deleted, preserved for audit

**Benefits:**
- Full transaction history even after deletion
- Ability to restore deleted data
- Compliance with data retention policies
- Better debugging and forensic analysis

**Query Pattern:**
```sql
-- Active records only
SELECT * FROM User WHERE deletedAt IS NULL

-- Deleted records
SELECT * FROM User WHERE deletedAt IS NOT NULL
```

---

## Settlement Flow (Expense → Payment)

```
1. User A pays $100 for lunch (4 people)
   │
   ├─ Expense record created ($100, paidBy: UserA)
   │
   └─ ExpenseSplits created (UserB, UserC, UserD each owing $25)
       At this point: Unpaid debt

2. User B sends User A $25 via Venmo
   │
   └─ PaymentTransaction created
       (initiatedBy: UserB, recipientId: UserA, amount: $25, method: "venmo")
       At this point: $25 of debt settled

3. Calculate remaining balance:
   Expense splits owed - Payment transactions = Net balance

```

---

## Ready for Step 2!
