/**
 * seed.js — BankVault Analytics
 * Inserts 50 realistic Indian banking customer documents
 * Run: node seed.js
 */

const mongoose = require('mongoose');
const Customer = require('./models/Customer');

const MONGO_URI = 'mongodb://127.0.0.1:27017/bankvault';

// ── Helper utilities ──────────────────────────────────────────
const rnd = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const rndFloat = (min, max, dec = 2) => parseFloat((Math.random() * (max - min) + min).toFixed(dec));
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const daysAgo = n => new Date(Date.now() - n * 86400000);

const cities = ['Mumbai', 'Delhi', 'Chennai', 'Pune', 'Hyderabad', 'Kolkata'];
const branches = {
  Mumbai: ['BR001', 'BR002', 'BR003'],
  Delhi: ['BR004', 'BR005', 'BR006'],
  Chennai: ['BR007', 'BR008'],
  Pune: ['BR009', 'BR010'],
  Hyderabad: ['BR011', 'BR012'],
  Kolkata: ['BR013', 'BR014']
};

const firstNamesMale = [
  'Aarav', 'Rohan', 'Vikram', 'Karan', 'Arjun', 'Suresh', 'Rajesh',
  'Nikhil', 'Amit', 'Sanjay', 'Deepak', 'Rahul', 'Manish', 'Varun',
  'Ankit', 'Pawan', 'Mohit', 'Gaurav', 'Tarun', 'Shubham'
];
const firstNamesFemale = [
  'Priya', 'Anjali', 'Sneha', 'Pooja', 'Neha', 'Divya', 'Kavya',
  'Riya', 'Simran', 'Meera', 'Lakshmi', 'Swati', 'Nidhi', 'Isha',
  'Shreya', 'Komal', 'Pallavi', 'Deepa', 'Sonia', 'Tanvi'
];
const lastNames = [
  'Sharma', 'Patel', 'Iyer', 'Reddy', 'Nair', 'Mehta', 'Joshi',
  'Agarwal', 'Verma', 'Singh', 'Kumar', 'Bose', 'Chatterjee', 'Das',
  'Gupta', 'Malhotra', 'Kapoor', 'Bhatt', 'Pillai', 'Shah'
];

const accountTypes = ['Savings', 'Current', 'Fixed Deposit'];
const loanTypes = ['Home', 'Personal', 'Car', 'Education'];
const loanStatuses = ['Approved', 'Rejected', 'Pending'];
const cardTypes = ['Visa', 'MasterCard', 'Amex'];
const txnTypes = ['Credit', 'Debit'];
const feedbackTypes = ['Complaint', 'Suggestion', 'Compliment'];
const resolutionStatuses = ['Resolved', 'Pending', 'Escalated'];

// ── Document generator ────────────────────────────────────────
function generateCustomer(index) {
  const custNum = String(index + 1).padStart(3, '0');
  const customerId = `CUST${custNum}`;
  const gender = index % 2 === 0 ? 'Male' : 'Female';
  const firstName = gender === 'Male' ? pick(firstNamesMale) : pick(firstNamesFemale);
  const lastName = pick(lastNames);
  const city = cities[index % cities.length];
  const age = rnd(22, 68);
  const accountType = accountTypes[index % 3];
  const accountBalance = rnd(10000, 500000);
  const openDate = daysAgo(rnd(365, 2920));
  const lastTxnDate = daysAgo(rnd(1, 90));

  // ── Transactions (2–5 per customer) ─────────────────────────
  const txnCount = rnd(2, 5);
  const transactions = [];
  let runningBalance = accountBalance;
  for (let t = 0; t < txnCount; t++) {
    const txnType = pick(txnTypes);
    const txnAmount = rnd(500, 50000);
    runningBalance = txnType === 'Credit'
      ? runningBalance + txnAmount
      : Math.max(runningBalance - txnAmount, 100);
    const branchArr = branches[city];
    transactions.push({
      transactionId: `TXN${custNum}${String(t + 1).padStart(2, '0')}`,
      transactionDate: daysAgo(rnd(1, 180)),
      transactionType: txnType,
      transactionAmount: txnAmount,
      accountBalanceAfterTransaction: runningBalance,
      branchId: pick(branchArr)
    });
  }

  // ── Loan ─────────────────────────────────────────────────────
  // ~40% Approved, 30% Pending, 30% Rejected
  let loanStatusVal;
  const loanRoll = index % 10;
  if (loanRoll < 4) loanStatusVal = 'Approved';
  else if (loanRoll < 7) loanStatusVal = 'Pending';
  else loanStatusVal = 'Rejected';

  const loanAmount = rnd(50000, 2000000);
  const loan = {
    loanId: `LOAN${custNum}`,
    loanAmount,
    loanType: pick(loanTypes),
    interestRate: rndFloat(6.5, 18.5),
    loanTerm: pick([12, 24, 36, 60, 120, 180, 240]),
    approvalRejectionDate: loanStatusVal !== 'Pending' ? daysAgo(rnd(30, 365)) : null,
    loanStatus: loanStatusVal
  };

  // ── Card ──────────────────────────────────────────────────────
  const creditLimit = rnd(50000, 500000);
  const creditCardBalance = rnd(0, creditLimit);
  const card = {
    cardId: `CARD${custNum}`,
    cardType: pick(cardTypes),
    creditLimit,
    creditCardBalance,
    minimumPaymentDue: Math.floor(creditCardBalance * 0.05),
    paymentDueDate: daysAgo(-rnd(5, 30)),     // future date
    lastCreditCardPaymentDate: daysAgo(rnd(10, 60)),
    rewardsPoints: rnd(100, 5000)
  };

  // ── Feedback ──────────────────────────────────────────────────
  const feedbackType = pick(feedbackTypes);
  const isResolved = pick([true, false]);
  const feedback = {
    feedbackId: `FB${custNum}`,
    feedbackDate: daysAgo(rnd(5, 300)),
    feedbackType,
    resolutionStatus: isResolved ? 'Resolved' : pick(['Pending', 'Escalated']),
    resolutionDate: isResolved ? daysAgo(rnd(1, 10)) : null
  };

  // ── Anomaly (~20% true) ────────────────────────────────────────
  const anomaly = index % 5 === 0;

  return {
    customerId,
    firstName,
    lastName,
    age,
    gender,
    address: `${rnd(1, 999)}, ${pick(['MG Road', 'Nehru Street', 'Gandhi Nagar', 'Civil Lines', 'Park Avenue', 'Lake View Colony'])}`,
    city,
    contactNumber: `9${rnd(100000000, 999999999)}`,
    email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}${rnd(10, 99)}@${pick(['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com'])}`,
    accountType,
    accountBalance,
    dateOfAccountOpening: openDate,
    lastTransactionDate: lastTxnDate,
    transactions,
    loan,
    card,
    feedback,
    anomaly
  };
}

// ── Seed execution ────────────────────────────────────────────
async function seed() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('✅ Connected to MongoDB — bankvault database');

    // Drop existing customers for a clean seed
    await Customer.deleteMany({});
    console.log('🗑️  Cleared existing customers collection');

    const customers = Array.from({ length: 50 }, (_, i) => generateCustomer(i));
    await Customer.insertMany(customers);

    console.log(`✅ Inserted ${customers.length} customer documents successfully`);
    console.log('\n📊 Sample distribution:');
    console.log('   Cities:', [...new Set(customers.map(c => c.city))].join(', '));
    console.log('   Loan statuses:', {
      Approved: customers.filter(c => c.loan.loanStatus === 'Approved').length,
      Pending: customers.filter(c => c.loan.loanStatus === 'Pending').length,
      Rejected: customers.filter(c => c.loan.loanStatus === 'Rejected').length
    });
    console.log('   Anomalies:', customers.filter(c => c.anomaly).length);
    console.log('   Avg transactions per customer:', (customers.reduce((s, c) => s + c.transactions.length, 0) / customers.length).toFixed(1));

  } catch (err) {
    console.error('❌ Seed error:', err.message);
  } finally {
    await mongoose.disconnect();
    console.log('\n🔌 Disconnected from MongoDB');
  }
}

seed();
