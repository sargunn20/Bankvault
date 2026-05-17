/**
 * routes/queries.js — BankVault Analytics
 * All 14 MongoDB demonstration endpoints.
 * Each endpoint returns: { queryName, mongoQuery, result }
 */

const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Customer = require('../models/Customer');

// ════════════════════════════════════════════════════════════════
// SECTION 1 — Collections: find(), findOne(), limit, skip, sort
// ════════════════════════════════════════════════════════════════

/**
 * GET /api/q1
 * Query Name: "High Balance Customers (Paginated)"
 * SYLLABUS: find(), Projection, AND condition, sort, limit, skip
 */
router.get('/q1', async (req, res) => {
  try {
    const result = await Customer.find(
      { accountBalance: { $gt: 100000 }, gender: 'Female' },   // AND condition
      { firstName: 1, lastName: 1, city: 1, accountBalance: 1, _id: 0 }  // projection
    )
      .sort({ accountBalance: -1 })
      .limit(10)
      .skip(0)
      .lean();

    res.json({
      queryName: 'High Balance Customers (Paginated)',
      mongoQuery: `db.customers.find(
  { accountBalance: { $gt: 100000 }, gender: "Female" },
  { firstName: 1, lastName: 1, city: 1, accountBalance: 1, _id: 0 }
).sort({ accountBalance: -1 }).limit(10).skip(0)`,
      result
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/q2
 * Query Name: "Multi-City OR Account Type Search"
 * SYLLABUS: OR condition, IN condition, sort, limit
 */
router.get('/q2', async (req, res) => {
  try {
    const result = await Customer.find({
      $or: [
        { city: 'Mumbai' },
        { city: 'Chennai' },
        { accountType: 'Fixed Deposit' },
        { city: { $in: ['Delhi', 'Pune', 'Kolkata'] } }   // $in on city array
      ]
    })
      .select('firstName lastName city accountType accountBalance -_id')
      .sort({ lastName: 1 })
      .limit(15)
      .lean();

    res.json({
      queryName: 'Multi-City OR Account Type Search',
      mongoQuery: `db.customers.find({
  $or: [
    { city: "Mumbai" },
    { city: "Chennai" },
    { accountType: "Fixed Deposit" },
    { city: { $in: ["Delhi", "Pune", "Kolkata"] } }
  ]
}).sort({ lastName: 1 }).limit(15)`,
      result
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/q3
 * Query Name: "Single Customer Profile Lookup"
 * SYLLABUS: findOne()
 */
router.get('/q3', async (req, res) => {
  try {
    const result = await Customer.findOne({ customerId: 'CUST001' }).lean();

    res.json({
      queryName: 'Single Customer Profile Lookup',
      mongoQuery: `db.customers.findOne({ customerId: "CUST001" })`,
      result
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/q4
 * Query Name: "Count of Anomalous Accounts by City"
 * SYLLABUS: countDocuments, AND condition
 */
router.get('/q4', async (req, res) => {
  const result = await Customer.countDocuments({
    anomaly: true,
    age: { $gt: 30 }
  });

  res.json({
    queryName: "Count of Anomalous Accounts",
    mongoQuery: `db.customers.countDocuments({ anomaly: true, age: { $gt: 30 } })`,
    result: Number(result)  // 👈 THIS is the fix — convert to plain JS number
  });
});

// ════════════════════════════════════════════════════════════════
// SECTION 2 — JavaScript / Update Operators
// ════════════════════════════════════════════════════════════════

/**
 * PUT /api/q5
 * Query Name: "Bulk Reward Points Increment for Visa Cardholders"
 * SYLLABUS: updateMany (updating multiple documents), $inc, $set
 */
router.put('/q5', async (req, res) => {
  try {
    const updateResult = await Customer.updateMany(
      { 'card.cardType': 'Visa', 'card.rewardsPoints': { $lt: 500 } },
      {
        $inc: { 'card.rewardsPoints': 100 },
        $set: { 'card.lastCreditCardPaymentDate': new Date() }
      }
    );

    res.json({
      queryName: 'Bulk Reward Points Increment for Visa Cardholders',
      mongoQuery: `db.customers.updateMany(
  { "card.cardType": "Visa", "card.rewardsPoints": { $lt: 500 } },
  {
    $inc: { "card.rewardsPoints": 100 },
    $set: { "card.lastCreditCardPaymentDate": new Date() }
  }
)`,
      result: {
        matchedCount: updateResult.matchedCount,
        modifiedCount: updateResult.modifiedCount,
        message: `${updateResult.modifiedCount} Visa cardholders updated — +100 reward points & payment date refreshed`
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * PUT /api/q6
 * Query Name: "Push New Transaction to Embedded Array"
 * SYLLABUS: update of embedded documents, $push (update operator)
 */
router.put('/q6', async (req, res) => {
  const newTransaction = {
    transactionId: `TXN-LIVE-${Date.now()}`,
    transactionDate: new Date(),
    transactionType: 'Credit',
    transactionAmount: 25000,
    accountBalanceAfterTransaction: 175000,
    branchId: 'BR001'
  };

  try {
    const updateResult = await Customer.updateOne(
      { customerId: 'CUST003' },
      { $push: { transactions: newTransaction } }
    );

    res.json({
      queryName: 'Push New Transaction to Embedded Array',
      mongoQuery: `db.customers.updateOne(
  { customerId: "CUST003" },
  {
    $push: {
      transactions: {
        transactionId: "TXN-LIVE-<timestamp>",
        transactionDate: new Date(),
        transactionType: "Credit",
        transactionAmount: 25000,
        accountBalanceAfterTransaction: 175000,
        branchId: "BR001"
      }
    }
  }
)`,
      result: {
        matchedCount: updateResult.matchedCount,
        modifiedCount: updateResult.modifiedCount,
        newTransaction,
        message: `Transaction pushed to CUST003's embedded transactions array`
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * PUT /api/q7
 * Query Name: "Loan Status Bulk Approval with Conditions"
 * SYLLABUS: updating multiple documents, $set on embedded object
 */
router.put('/q7', async (req, res) => {
  try {
    const updateResult = await Customer.updateMany(
      { 'loan.loanStatus': 'Pending', 'loan.loanAmount': { $lt: 200000 } },
      {
        $set: {
          'loan.loanStatus': 'Approved',
          'loan.approvalRejectionDate': new Date()
        }
      }
    );

    res.json({
      queryName: 'Loan Status Bulk Approval with Conditions',
      mongoQuery: `db.customers.updateMany(
  { "loan.loanStatus": "Pending", "loan.loanAmount": { $lt: 200000 } },
  {
    $set: {
      "loan.loanStatus": "Approved",
      "loan.approvalRejectionDate": new Date()
    }
  }
)`,
      result: {
        matchedCount: updateResult.matchedCount,
        modifiedCount: updateResult.modifiedCount,
        message: `${updateResult.modifiedCount} pending loans under ₹2,00,000 approved and dated today`
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


// ════════════════════════════════════════════════════════════════
// SECTION 3 — Aggregation Pipelines
// ════════════════════════════════════════════════════════════════

/**
 * GET /api/q8
 * Query Name: "Branch-wise Transaction Volume & Average Amount"
 * SYLLABUS: Aggregation ($unwind, $group, $sort, $limit)
 */
router.get('/q8', async (req, res) => {
  try {
    const result = await Customer.aggregate([
      // 1. Flatten the transactions array so each transaction is a separate document
      { $unwind: '$transactions' },

      // 2. Group by branchId and calculate metrics
      {
        $group: {
          _id: '$transactions.branchId',
          totalTransactions: { $sum: 1 },
          totalAmount: { $sum: '$transactions.transactionAmount' },
          avgAmount: { $avg: '$transactions.transactionAmount' },
          maxTransaction: { $max: '$transactions.transactionAmount' },
          minTransaction: { $min: '$transactions.transactionAmount' }
        }
      },

      // 3. Sort by the highest total volume of money
      { $sort: { totalAmount: -1 } },

      // 4. Take the top 5 performing branches
      { $limit: 5 },

      // 5. Clean up the output: rename _id and round decimals
      {
        $project: {
          branchId: '$_id',
          totalTransactions: 1,
          totalAmount: 1,
          avgAmount: { $round: ['$avgAmount', 2] },
          maxTransaction: 1,
          minTransaction: 1,
          _id: 0
        }
      }
    ]);

    res.json({
      queryName: 'Branch-wise Transaction Volume & Average Amount',
      mongoQuery: `db.customers.aggregate([
  { $unwind: "$transactions" },
  {
    $group: {
      _id: "$transactions.branchId",
      totalTransactions: { $sum: 1 },
      totalAmount: { $sum: "$transactions.transactionAmount" },
      avgAmount: { $avg: "$transactions.transactionAmount" },
      maxTransaction: { $max: "$transactions.transactionAmount" },
      minTransaction: { $min: "$transactions.transactionAmount" }
    }
  },
  { $sort: { totalAmount: -1 } },
  { $limit: 5 }
])`,
      result
    });
  } catch (err) {
    res.status(500).json({ error: "Aggregation Error: " + err.message });
  }
});

/**
 * GET /api/q9
 * Query Name: "Loan Type Risk Analysis with Account Balance Bands"
 * SYLLABUS: Aggregation ($match, $addFields, $group, $switch)
 */
router.get('/q9', async (req, res) => {
  try {
    const result = await Customer.aggregate([
      { $match: { 'loan.loanStatus': 'Approved' } },
      {
        $addFields: {
          balanceBand: {
            $switch: {
              branches: [
                { case: { $lt: ['$accountBalance', 25000] }, then: 'Low' },
                { case: { $and: [{ $gte: ['$accountBalance', 25000] }, { $lte: ['$accountBalance', 100000] }] }, then: 'Medium' }
              ],
              default: 'High'
            }
          }
        }
      },
      {
        $group: {
          _id: { loanType: '$loan.loanType', balanceBand: '$balanceBand' },
          count: { $sum: 1 },
          avgInterestRate: { $avg: '$loan.interestRate' },
          totalLoanAmount: { $sum: '$loan.loanAmount' }
        }
      },
      {
        $sort: { '_id.loanType': 1, totalLoanAmount: -1 }
      },
      {
        $project: {
          loanType: '$_id.loanType',
          balanceBand: '$_id.balanceBand',
          count: 1,
          avgInterestRate: { $round: ['$avgInterestRate', 2] },
          totalLoanAmount: 1,
          _id: 0
        }
      }
    ]);

    res.json({
      queryName: 'Loan Type Risk Analysis with Account Balance Bands',
      mongoQuery: `db.customers.aggregate([
  { $match: { "loan.loanStatus": "Approved" } },
  {
    $addFields: {
      balanceBand: {
        $switch: {
          branches: [
            { case: { $lt: ["$accountBalance", 25000] }, then: "Low" },
            { case: { $and: [{ $gte: ["$accountBalance", 25000] }, { $lte: ["$accountBalance", 100000] }] }, then: "Medium" }
          ],
          default: "High"
        }
      }
    }
  },
  {
    $group: {
      _id: { loanType: "$loan.loanType", balanceBand: "$balanceBand" },
      count: { $sum: 1 },
      avgInterestRate: { $avg: "$loan.interestRate" },
      totalLoanAmount: { $sum: "$loan.loanAmount" }
    }
  },
  { $sort: { "_id.loanType": 1, totalLoanAmount: -1 } }
])`,
      result
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/q10
 * Query Name: "Customer Lifetime Transaction Summary with Anomaly Flag"
 * SYLLABUS: Aggregation (complex pipeline, $cond, $addFields, $project)
 */
router.get('/q10', async (req, res) => {
  try {
    const result = await Customer.aggregate([
      { $unwind: '$transactions' },
      {
        $group: {
          _id: '$customerId',
          firstName: { $first: '$firstName' },
          lastName: { $first: '$lastName' },
          anomaly: { $first: '$anomaly' },
          transactionCount: { $sum: 1 },
          totalCredited: {
            $sum: {
              $cond: [
                { $eq: ['$transactions.transactionType', 'Credit'] },
                '$transactions.transactionAmount',
                0
              ]
            }
          },
          totalDebited: {
            $sum: {
              $cond: [
                { $eq: ['$transactions.transactionType', 'Debit'] },
                '$transactions.transactionAmount',
                0
              ]
            }
          },
          lastTxnDate: { $max: '$transactions.transactionDate' }
        }
      },
      {
        $addFields: {
          netFlow: { $subtract: ['$totalCredited', '$totalDebited'] }
        }
      },
      { $match: { transactionCount: { $gt: 3 } } },
      { $sort: { netFlow: -1 } },
      {
        $project: {
          customerId: '$_id',
          firstName: 1,
          lastName: 1,
          anomaly: 1,
          transactionCount: 1,
          totalCredited: 1,
          totalDebited: 1,
          netFlow: 1,
          lastTxnDate: 1,
          _id: 0
        }
      }
    ]);

    res.json({
      queryName: 'Customer Lifetime Transaction Summary with Anomaly Flag',
      mongoQuery: `db.customers.aggregate([
  { $unwind: "$transactions" },
  {
    $group: {
      _id: "$customerId",
      firstName:        { $first: "$firstName" },
      lastName:         { $first: "$lastName" },
      anomaly:          { $first: "$anomaly" },
      transactionCount: { $sum: 1 },
      totalCredited: {
        $sum: { $cond: [{ $eq: ["$transactions.transactionType","Credit"] }, "$transactions.transactionAmount", 0] }
      },
      totalDebited: {
        $sum: { $cond: [{ $eq: ["$transactions.transactionType","Debit"] }, "$transactions.transactionAmount", 0] }
      },
      lastTxnDate: { $max: "$transactions.transactionDate" }
    }
  },
  { $addFields: { netFlow: { $subtract: ["$totalCredited","$totalDebited"] } } },
  { $match: { transactionCount: { $gt: 3 } } },
  { $sort: { netFlow: -1 } },
  { $project: { customerId: "$_id", firstName:1, lastName:1, anomaly:1, transactionCount:1, totalCredited:1, totalDebited:1, netFlow:1, lastTxnDate:1, _id:0 } }
])`,
      result
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/q11
 * Query Name: "City-wise Gender Distribution of High-Risk Accounts"
 * SYLLABUS: Aggregation ($expr, double $group, $cond for pivot)
 */
router.get('/q11', async (req, res) => {
  try {
    const result = await Customer.aggregate([
      {
        $match: {
          $or: [
            { anomaly: true },
            { $expr: { $gt: ['$card.creditCardBalance', { $multiply: ['$card.creditLimit', 0.8] }] } }
          ]
        }
      },
      {
        $group: {
          _id: { city: '$city', gender: '$gender' },
          count: { $sum: 1 }
        }
      },
      {
        $group: {
          _id: '$_id.city',
          Male: {
            $sum: { $cond: [{ $eq: ['$_id.gender', 'Male'] }, '$count', 0] }
          },
          Female: {
            $sum: { $cond: [{ $eq: ['$_id.gender', 'Female'] }, '$count', 0] }
          },
          total: { $sum: '$count' }
        }
      },
      { $sort: { _id: 1 } },
      {
        $project: {
          city: '$_id',
          Male: 1,
          Female: 1,
          total: 1,
          _id: 0
        }
      }
    ]);

    res.json({
      queryName: 'City-wise Gender Distribution of High-Risk Accounts',
      mongoQuery: `db.customers.aggregate([
  {
    $match: {
      $or: [
        { anomaly: true },
        { $expr: { $gt: ["$card.creditCardBalance", { $multiply: ["$card.creditLimit", 0.8] }] } }
      ]
    }
  },
  { $group: { _id: { city: "$city", gender: "$gender" }, count: { $sum: 1 } } },
  {
    $group: {
      _id: "$_id.city",
      Male:   { $sum: { $cond: [{ $eq: ["$_id.gender","Male"]   }, "$count", 0] } },
      Female: { $sum: { $cond: [{ $eq: ["$_id.gender","Female"] }, "$count", 0] } },
      total:  { $sum: "$count" }
    }
  },
  { $sort: { _id: 1 } }
])`,
      result
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


// ════════════════════════════════════════════════════════════════
// SECTION 4 — Indexes
// ════════════════════════════════════════════════════════════════

/**
 * GET /api/q12
 * Query Name: "Index Usage Demonstration — Compound Index Query"
 * SYLLABUS: Compound index, Get Indices of a Collection
 */
router.get('/q12', async (req, res) => {
  try {
    const explainResult = await Customer.find(
      { city: 'Mumbai', accountType: 'Savings' }
    ).explain('executionStats');

    const winningPlan = explainResult.queryPlanner.winningPlan;
    const execStats = explainResult.executionStats;

    res.json({
      queryName: 'Index Usage Demonstration — Compound Index Query',
      mongoQuery: `db.customers.find(
  { city: "Mumbai", accountType: "Savings" }
).explain("executionStats")`,
      result: {
        winningPlan,
        totalDocsExamined: execStats.totalDocsExamined,
        totalDocsReturned: execStats.nReturned,
        executionTimeMillis: execStats.executionTimeMillis,
        indexUsed: winningPlan?.inputStage?.indexName || winningPlan?.inputStage?.inputStage?.indexName || 'See winningPlan',
        summary: `Query examined ${execStats.totalDocsExamined} docs, returned ${execStats.nReturned} docs in ${execStats.executionTimeMillis}ms`
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/q13
 * Query Name: "List All Indexes on customers Collection"
 * SYLLABUS: List indexes / Get Indices of a Collection
 */
router.get('/q13', async (req, res) => {
  try {
    const indexes = await Customer.collection.indexes();

    res.json({
      queryName: 'List All Indexes on customers Collection',
      mongoQuery: `db.customers.getIndexes()`,
      result: indexes
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/q14
 * Query Name: "Partial Index Query — Affluent Customer Fast Lookup"
 * SYLLABUS: Partial index
 */
router.get('/q14', async (req, res) => {
  const customers = await Customer.find(
    { accountBalance: { $gt: 50000 } }
  ).sort({ accountBalance: -1 }).limit(10).lean();

  const explain = await Customer.find(
    { accountBalance: { $gt: 50000 } }
  ).sort({ accountBalance: -1 }).limit(10).explain("executionStats");

  res.json({
    queryName: "Partial Index — Affluent Customer Fast Lookup",
    mongoQuery: `db.customers.find({ accountBalance: { $gt: 50000 } }).sort({ accountBalance: -1 }).limit(10)`,
    result: customers,                    // 👈 array goes here
    indexUsed: explain.queryPlanner?.winningPlan?.stage ?? "N/A",
    totalDocsExamined: explain.executionStats?.totalDocsExamined ?? "N/A"
  });
});

module.exports = router;