/**
 * ============================================================
 * BankVault Analytics — Customer Mongoose Schema
 * ============================================================
 *
 * INDEX STRATEGY (Banking Domain Rationale):
 * ----------------------------------------------------------
 *
 * 1. UNIQUE INDEX on customerId
 *    → Each customer has a globally unique ID. Using a unique
 *      index prevents duplicate customer registrations and
 *      enables O(1) lookups by customer ID (e.g., profile pages).
 *
 * 2. COMPOUND INDEX on { city: 1, accountType: 1 }
 *    → Branch managers frequently generate city-wise reports
 *      filtered by account type (e.g., "All Savings accounts
 *      in Mumbai"). A compound index supports both individual
 *      city queries AND combined city+accountType queries
 *      using a single index, avoiding full collection scans.
 *
 * 3. SPARSE INDEX on { "loan.loanId": 1 }
 *    → Not all customers have an active loan. A sparse index
 *      skips documents where loan.loanId is null/missing,
 *      keeping the index small and efficient. Ideal for loan
 *      portfolio lookups without penalising non-borrowing
 *      customers in storage or query cost.
 *
 * 4. PARTIAL INDEX on accountBalance > 50000
 *    → VIP customers (balance > 50,000) are a subset of all
 *      customers but are queried very frequently for wealth
 *      management reports. A partial index covers only this
 *      subset, making the index lean and avoiding unnecessary
 *      indexing of low-balance accounts.
 *
 * 5. SINGLE-FIELD INDEX on age
 *    → Age-based segmentation (e.g., senior citizen schemes,
 *      youth savings plans) is a common banking analytics use
 *      case. A single-field index on age accelerates range
 *      queries like "customers aged 55–70 eligible for pension
 *      accounts".
 * ============================================================
 */

const mongoose = require('mongoose');

// ── Transaction Sub-Schema ───────────────────────────────────
const TransactionSchema = new mongoose.Schema({
  transactionId: { type: String, required: true },
  transactionDate: { type: Date, required: true },
  transactionType: { type: String, enum: ['Credit', 'Debit'], required: true },
  transactionAmount: { type: Number, required: true },
  accountBalanceAfterTransaction: { type: Number, required: true },
  branchId: { type: String, required: true }
}, { _id: false });

// ── Loan Sub-Schema ──────────────────────────────────────────
const LoanSchema = new mongoose.Schema({
  loanId: { type: String, default: null },
  loanAmount: { type: Number, default: 0 },
  loanType: { type: String, enum: ['Home', 'Personal', 'Car', 'Education'], default: null },
  interestRate: { type: Number, default: 0 },
  loanTerm: { type: Number, default: 0 },                // in months
  approvalRejectionDate: { type: Date, default: null },
  loanStatus: { type: String, enum: ['Approved', 'Rejected', 'Pending'], default: 'Pending' }
}, { _id: false });

// ── Card Sub-Schema ──────────────────────────────────────────
const CardSchema = new mongoose.Schema({
  cardId: { type: String, required: true },
  cardType: { type: String, enum: ['Visa', 'MasterCard', 'Amex'], required: true },
  creditLimit: { type: Number, required: true },
  creditCardBalance: { type: Number, default: 0 },
  minimumPaymentDue: { type: Number, default: 0 },
  paymentDueDate: { type: Date, required: true },
  lastCreditCardPaymentDate: { type: Date, default: null },
  rewardsPoints: { type: Number, default: 0 }
}, { _id: false });

// ── Feedback Sub-Schema ──────────────────────────────────────
const FeedbackSchema = new mongoose.Schema({
  feedbackId: { type: String, required: true },
  feedbackDate: { type: Date, required: true },
  feedbackType: { type: String, enum: ['Complaint', 'Suggestion', 'Compliment'], required: true },
  resolutionStatus: { type: String, enum: ['Resolved', 'Pending', 'Escalated'], default: 'Pending' },
  resolutionDate: { type: Date, default: null }
}, { _id: false });

// ── Main Customer Schema ─────────────────────────────────────
const CustomerSchema = new mongoose.Schema({
  customerId: { type: String, required: true, unique: true },
  firstName: { type: String, required: true },
  lastName: { type: String, required: true },
  age: { type: Number, required: true, min: 18, max: 90 },
  gender: { type: String, enum: ['Male', 'Female'], required: true },
  address: { type: String, required: true },
  city: { type: String, required: true },
  contactNumber: { type: String, required: true },
  email: { type: String, required: true },
  accountType: { type: String, enum: ['Savings', 'Current', 'Fixed Deposit'], required: true },
  accountBalance: { type: Number, required: true, default: 0 },
  dateOfAccountOpening: { type: Date, required: true },
  lastTransactionDate: { type: Date, required: true },

  transactions: [TransactionSchema],
  loan: { type: LoanSchema, default: () => ({}) },
  card: { type: CardSchema, required: true },
  feedback: { type: FeedbackSchema, required: true },

  anomaly: { type: Boolean, default: false }
}, {
  timestamps: true,
  collection: 'customers'
});

// ── Index Definitions ────────────────────────────────────────

// 1. Unique index on customerId (already set via schema unique:true above)

// 2. Compound index: city + accountType (branch-wise account type reports)
CustomerSchema.index({ city: 1, accountType: 1 });

// 3. Sparse index on loan.loanId (only indexes customers WITH a loan)
CustomerSchema.index({ 'loan.loanId': 1 }, { sparse: true });

// 4. Partial index on accountBalance: only indexes high-balance (VIP) customers
CustomerSchema.index(
  { accountBalance: 1 },
  { partialFilterExpression: { accountBalance: { $gt: 50000 } } }
);

// 5. Single-field index on age (age-based product eligibility queries)
CustomerSchema.index({ age: 1 });

module.exports = mongoose.model('Customer', CustomerSchema);
