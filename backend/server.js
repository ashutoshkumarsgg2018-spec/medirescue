require('dotenv').config();
const adminRoutes = require('./routes/adminRoutes');
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');
const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const driverRoutes = require('./routes/driverRoutes');
const emergencyRoutes = require('./routes/emergencyRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const { notFound, errorHandler } = require('./middleware/errorHandler');


const ambulanceRoutes = require('./routes/ambulanceRoutes');
const app = express();
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials: true }));
app.use(express.json({ limit: '20kb' }));
app.use(cookieParser());

app.get('/api/health', (req, res) => res.json({ success: true, message: 'MediRescue AI API is running' }));
app.use('/api/auth', authRoutes);
app.use('/api/driver', driverRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/emergencies', emergencyRoutes);
app.use('/api/ambulances', ambulanceRoutes);
app.use('/api/bookings', bookingRoutes);
console.log('BOOKING ROUTES MOUNTED');
app.use('/api/bookings', (req, res, next) => {
  console.log('BOOKINGS REQUEST:', req.method, req.originalUrl);
  next();
});
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
async function start() {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error('JWT_SECRET must be configured and contain at least 32 characters.');
  }
  await connectDB();
  app.listen(PORT, () => console.log(`MediRescue API listening on port ${PORT}`));
}

start().catch((error) => {
  console.error('Failed to start server:', error.message);
  process.exit(1);
});
