const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Transaction = require("../models/Transaction");

// Generate JWT token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "30d" });
};

// Seed sample transactions for a new user
const seedTransactions = async (userId) => {
  const now = new Date();

  const sampleTransactions = [
    // Current month
    {
      userId,
      title: "Salary Credit",
      amount: 85000,
      category: "Others",
      type: "income",
      date: new Date(now.getFullYear(), now.getMonth(), 1),
      merchantName: "Employer Corp",
    },
    {
      userId,
      title: "Grocery Shopping",
      amount: 3200,
      category: "Food",
      type: "expense",
      date: new Date(now.getFullYear(), now.getMonth(), 3),
      merchantName: "BigBasket",
      upiId: "bigbasket@upi",
    },
    {
      userId,
      title: "Electricity Bill",
      amount: 1800,
      category: "Bills",
      type: "expense",
      date: new Date(now.getFullYear(), now.getMonth(), 5),
      merchantName: "MSEB",
      upiId: "mseb@upi",
    },
    {
      userId,
      title: "Uber Ride",
      amount: 450,
      category: "Travel",
      type: "expense",
      date: new Date(now.getFullYear(), now.getMonth(), 7),
      merchantName: "Uber",
      upiId: "uber@upi",
    },
    {
      userId,
      title: "Amazon Shopping",
      amount: 2600,
      category: "Shopping",
      type: "expense",
      date: new Date(now.getFullYear(), now.getMonth(), 9),
      merchantName: "Amazon",
      upiId: "amazon@upi",
    },
    {
      userId,
      title: "Doctor Visit",
      amount: 800,
      category: "Health",
      type: "expense",
      date: new Date(now.getFullYear(), now.getMonth(), 11),
      merchantName: "City Hospital",
    },
    {
      userId,
      title: "Freelance Payment",
      amount: 15000,
      category: "Others",
      type: "income",
      date: new Date(now.getFullYear(), now.getMonth(), 13),
    },
    {
      userId,
      title: "Zomato Order",
      amount: 620,
      category: "Food",
      type: "expense",
      date: new Date(now.getFullYear(), now.getMonth(), 15),
      merchantName: "Zomato",
      upiId: "zomato@upi",
    },
    // Previous month
    {
      userId,
      title: "Salary Credit",
      amount: 85000,
      category: "Others",
      type: "income",
      date: new Date(now.getFullYear(), now.getMonth() - 1, 1),
      merchantName: "Employer Corp",
    },
    {
      userId,
      title: "Rent Payment",
      amount: 22000,
      category: "Bills",
      type: "expense",
      date: new Date(now.getFullYear(), now.getMonth() - 1, 2),
    },
    {
      userId,
      title: "Grocery Shopping",
      amount: 4100,
      category: "Food",
      type: "expense",
      date: new Date(now.getFullYear(), now.getMonth() - 1, 5),
      merchantName: "DMart",
    },
    {
      userId,
      title: "Metro Card Recharge",
      amount: 500,
      category: "Travel",
      type: "expense",
      date: new Date(now.getFullYear(), now.getMonth() - 1, 7),
    },
    {
      userId,
      title: "Netflix Subscription",
      amount: 649,
      category: "Bills",
      type: "expense",
      date: new Date(now.getFullYear(), now.getMonth() - 1, 10),
      merchantName: "Netflix",
    },
    {
      userId,
      title: "Side Project Income",
      amount: 8000,
      category: "Others",
      type: "income",
      date: new Date(now.getFullYear(), now.getMonth() - 1, 14),
    },
    {
      userId,
      title: "Gym Membership",
      amount: 1200,
      category: "Health",
      type: "expense",
      date: new Date(now.getFullYear(), now.getMonth() - 1, 16),
    },
    // Two months ago
    {
      userId,
      title: "Salary Credit",
      amount: 85000,
      category: "Others",
      type: "income",
      date: new Date(now.getFullYear(), now.getMonth() - 2, 1),
    },
    {
      userId,
      title: "Rent Payment",
      amount: 22000,
      category: "Bills",
      type: "expense",
      date: new Date(now.getFullYear(), now.getMonth() - 2, 2),
    },
    {
      userId,
      title: "Shopping Spree",
      amount: 7500,
      category: "Shopping",
      type: "expense",
      date: new Date(now.getFullYear(), now.getMonth() - 2, 8),
      merchantName: "H&M",
    },
    {
      userId,
      title: "Flight Tickets",
      amount: 6200,
      category: "Travel",
      type: "expense",
      date: new Date(now.getFullYear(), now.getMonth() - 2, 11),
    },
    {
      userId,
      title: "Consulting Income",
      amount: 20000,
      category: "Others",
      type: "income",
      date: new Date(now.getFullYear(), now.getMonth() - 2, 20),
    },
  ];

  await Transaction.insertMany(sampleTransactions);
};

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
const register = async (req, res, next) => {
  try {
    const { name, phone, email, password, age, monthlyIncome, monthlyExpenses, bankName, enableUPI } = req.body;

    if (!name || !phone || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Name, phone, email, and password are required.",
      });
    }

    const userExists = await User.findOne({ $or: [{ email }, { phone }] });
    if (userExists) {
      return res.status(400).json({
        success: false,
        message: "User with this email or phone already exists.",
      });
    }

    const user = await User.create({
      name,
      phone,
      email,
      password,
      age,
      monthlyIncome: monthlyIncome || 0,
      monthlyExpenses: monthlyExpenses || 0,
      bankName,
      enableUPI: enableUPI || false,
    });

    // Seed sample transactions for the new user
    await seedTransactions(user._id);

    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        token,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
const login = async (req, res, next) => {
  try {
    const { email, phone, password } = req.body;

    if (!password || (!email && !phone)) {
      return res.status(400).json({
        success: false,
        message: "Email or phone and password are required.",
      });
    }

    const query = email ? { email } : { phone };
    const user = await User.findOne(query);

    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({
        success: false,
        message: "Invalid credentials.",
      });
    }

    const token = generateToken(user._id);

    res.json({
      success: true,
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        token,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current user profile
// @route   GET /api/auth/me
// @access  Private
const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select("-password");
    res.json({
      success: true,
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { register, login, getMe };
