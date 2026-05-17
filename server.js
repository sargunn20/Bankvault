/**
 * server.js — BankVault Analytics
 * Express application entry point with MongoDB connection via Mongoose
 */

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');

const Customer = require('./models/Customer');
const queriesRouter = require('./routes/queries');

const app = express();
const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/bankvault';

// ── Middleware ────────────────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// ── API Routes ────────────────────────────────────────────────
app.use('/api', queriesRouter);

// ── Health check ──────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  const state = mongoose.connection.readyState;
  const stateMap = { 0: 'disconnected', 1: 'connected', 2: 'connecting', 3: 'disconnecting' };
  res.json({
    status: 'ok',
    mongo: stateMap[state] || 'unknown',
    timestamp: new Date().toISOString()
  });
});

// ── Serve frontend ────────────────────────────────────────────
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ── MongoDB Connection ────────────────────────────────────────
async function startServer() {
  try {
    await mongoose.connect(MONGO_URI, {
      serverSelectionTimeoutMS: 5000
    });

    console.log('\n🏦 ══════════════════════════════════════════');
    console.log('   BankVault Analytics — Server Starting');
    console.log('═══════════════════════════════════════════\n');
    console.log('✅ MongoDB connected →', MONGO_URI);
    console.log('📂 Database: bankvault | Collection: customers\n');

    // Log all collection indexes on startup (Requirement #4)
    const indexes = await Customer.collection.getIndexes();
    console.log('📇 Active indexes on "customers" collection:');
    Object.entries(indexes).forEach(([name, index]) => {
      console.log(`   [${name}]`, JSON.stringify(index));
    });
    console.log('');

    app.listen(PORT, () => {
      console.log(`🚀 Server running at http://localhost:${PORT}`);
      console.log('📊 Dashboard: http://localhost:' + PORT);
      console.log('🔌 API base:  http://localhost:' + PORT + '/api\n');
    });

  } catch (err) {
    console.error('❌ MongoDB connection failed:', err.message);
    console.error('   Make sure MongoDB is running: mongod --dbpath /data/db');
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGINT', async () => {
  await mongoose.disconnect();
  console.log('\n🔌 MongoDB disconnected. Server shutting down.');
  process.exit(0);
});

startServer();
