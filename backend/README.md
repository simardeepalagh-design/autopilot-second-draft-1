# 🚀 Autopilot Backend

A complete REST API backend for the **Autopilot** fintech web app — built with Node.js, Express.js, and MongoDB.

---

## 📁 Project Structure

```
backend/
├── config/
│   └── db.js                  # MongoDB connection
├── controllers/
│   ├── authController.js      # Register, Login, Me + seed data
│   └── transactionController.js # All financial logic
├── middleware/
│   ├── authMiddleware.js      # JWT protect middleware
│   └── errorHandler.js        # Global error + 404 handler
├── models/
│   ├── User.js                # User schema
│   └── Transaction.js         # Transaction schema
├── routes/
│   ├── authRoutes.js          # /api/auth/*
│   └── transactionRoutes.js   # /api/*
├── .env.example               # Environment variable template
├── .gitignore
├── package.json
└── server.js                  # App entry point
```

---

## ⚙️ Setup

### 1. Install dependencies
```bash
cd backend
npm install
```

### 2. Configure environment
```bash
cp .env.example .env
```
Edit `.env`:
```
PORT=5000
MONGO_URI=mongodb://localhost:27017/autopilot
JWT_SECRET=your_strong_secret_key_here
```

### 3. Start the server
```bash
# Development (with auto-reload)
npm run dev

# Production
npm start
```

Server starts at: `http://localhost:5000`

---

## 🔑 Authentication

All protected routes require a Bearer token in the `Authorization` header:
```
Authorization: Bearer <your_jwt_token>
```

Tokens are returned on register/login and are valid for **30 days**.

---

## 📡 API Reference

### Base URL
```
http://localhost:5000/api
```

---

### 🔐 Auth Routes

#### Register
```http
POST /api/auth/register
```
**Body:**
```json
{
  "name": "Rohan Mehta",
  "phone": "9876543210",
  "email": "rohan@example.com",
  "password": "secret123",
  "age": 28,
  "monthlyIncome": 85000,
  "monthlyExpenses": 45000,
  "bankName": "HDFC Bank",
  "enableUPI": true
}
```
**Response:**
```json
{
  "success": true,
  "data": {
    "_id": "...",
    "name": "Rohan Mehta",
    "email": "rohan@example.com",
    "phone": "9876543210",
    "token": "<jwt_token>"
  }
}
```
> 🌱 **Auto-seeds 20 sample transactions** across the last 3 months on successful register.

---

#### Login
```http
POST /api/auth/login
```
**Body:**
```json
{
  "email": "rohan@example.com",
  "password": "secret123"
}
```
> You can also use `phone` instead of `email`.

---

#### Get Profile
```http
GET /api/auth/me
Authorization: Bearer <token>
```

---

### 💳 Transaction Routes

#### Get All Transactions
```http
GET /api/transactions
Authorization: Bearer <token>
```
**Query Params (optional):**
| Param | Type | Description |
|-------|------|-------------|
| `category` | String | Filter: Food, Travel, Shopping, Bills, Health, Others |
| `type` | String | Filter: `income` or `expense` |
| `page` | Number | Page number (default: 1) |
| `limit` | Number | Results per page (default: 50) |

**Response:**
```json
{
  "success": true,
  "data": {
    "transactions": [...],
    "total": 20,
    "page": 1,
    "pages": 1
  }
}
```

---

#### Add Transaction
```http
POST /api/transactions
Authorization: Bearer <token>
```
**Body:**
```json
{
  "title": "Zomato Order",
  "amount": 450,
  "category": "Food",
  "type": "expense",
  "date": "2025-03-15",
  "merchantName": "Zomato",
  "upiId": "zomato@upi"
}
```

---

### 📊 Summary
```http
GET /api/summary
Authorization: Bearer <token>
```
**Response:**
```json
{
  "success": true,
  "data": {
    "totalIncome": 213000,
    "totalExpense": 82000,
    "totalSavings": 131000,
    "categoryBreakdown": {
      "Food": 8320,
      "Bills": 24449,
      "Travel": 7150,
      "Shopping": 10100,
      "Health": 2000,
      "Others": 30000
    },
    "monthlyTrend": [
      { "month": "Oct 2024", "income": 85000, "expense": 35000, "savings": 50000 },
      ...
    ]
  }
}
```

---

### 💰 Wallet
```http
GET /api/wallet
Authorization: Bearer <token>
```
**Response:**
```json
{
  "success": true,
  "data": {
    "balance": 131000,
    "recentActivity": [...],
    "thisMonth": {
      "income": 100000,
      "expense": 8770,
      "savings": 91230
    }
  }
}
```

---

### 📅 Budget
```http
GET /api/budget?month=3&year=2025
Authorization: Bearer <token>
```
**Query Params (optional):**
| Param | Default | Description |
|-------|---------|-------------|
| `month` | current | Month number (1–12) |
| `year` | current | 4-digit year |

**Response:**
```json
{
  "success": true,
  "data": {
    "month": "March 2025",
    "groupedByDate": {
      "2025-03-01": [...],
      "2025-03-03": [...]
    },
    "monthlyTotal": {
      "income": 100000,
      "expense": 8770,
      "savings": 91230
    },
    "categoryTotals": {
      "Food": 3820,
      "Bills": 1800
    }
  }
}
```

---

### 🔥 Streaks
```http
GET /api/streaks
Authorization: Bearer <token>
```
**Response:**
```json
{
  "success": true,
  "data": {
    "currentStreak": 2,
    "longestStreak": 3,
    "totalSavedMonths": 8,
    "monthlyBreakdown": [
      {
        "month": "Apr 2024",
        "income": 85000,
        "expense": 65000,
        "savings": 20000,
        "saved": true
      },
      ...
    ]
  }
}
```

---

## 🌱 Seed Data

Every new user automatically gets **20 sample transactions** spanning 3 months:
- Monthly salary credits
- Rent & utility bills
- Food orders (Zomato, BigBasket)
- Travel (Uber, Metro, Flight)
- Shopping (Amazon, H&M)
- Healthcare
- Freelance/consulting income

This allows the frontend dashboards to display meaningful data immediately.

---

## 🛡️ Error Responses

All errors follow this format:
```json
{
  "success": false,
  "message": "Human-readable error message"
}
```

| Status | Meaning |
|--------|---------|
| `400` | Bad request / Validation error |
| `401` | Unauthorized (missing or invalid token) |
| `404` | Route not found |
| `500` | Internal server error |

---

## 🔌 Frontend Integration Example

```javascript
// In your HTML page — login and store token
async function login() {
  const res = await fetch('http://localhost:5000/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'user@email.com', password: 'pass123' })
  });
  const data = await res.json();
  localStorage.setItem('token', data.data.token);
}

// Fetch wallet data (protected route)
async function getWallet() {
  const token = localStorage.getItem('token');
  const res = await fetch('http://localhost:5000/api/wallet', {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  const data = await res.json();
  console.log(data.data.balance);
}
```
