const Transaction = require("../models/Transaction");

// @desc    Get all transactions for logged-in user
// @route   GET /api/transactions
// @access  Private
const getTransactions = async (req, res, next) => {
  try {
    const { category, type, limit = 50, page = 1 } = req.query;

    const filter = { userId: req.user._id };
    if (category) filter.category = category;
    if (type) filter.type = type;

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [transactions, total] = await Promise.all([
      Transaction.find(filter)
        .sort({ date: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      Transaction.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: {
        transactions,
        total,
        page: parseInt(page),
        pages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new transaction
// @route   POST /api/transactions
// @access  Private
const createTransaction = async (req, res, next) => {
  try {
    const { title, amount, category, type, date, merchantName, upiId } = req.body;

    if (!title || !amount || !type) {
      return res.status(400).json({
        success: false,
        message: "Title, amount, and type are required.",
      });
    }

    const transaction = await Transaction.create({
      userId: req.user._id,
      title,
      amount,
      category: category || "Others",
      type,
      date: date || new Date(),
      merchantName,
      upiId,
    });

    res.status(201).json({
      success: true,
      data: transaction,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get financial summary
// @route   GET /api/summary
// @access  Private
const getSummary = async (req, res, next) => {
  try {
    const transactions = await Transaction.find({ userId: req.user._id });

    const totalIncome = transactions
      .filter((t) => t.type === "income")
      .reduce((sum, t) => sum + t.amount, 0);

    const totalExpense = transactions
      .filter((t) => t.type === "expense")
      .reduce((sum, t) => sum + t.amount, 0);

    const totalSavings = totalIncome - totalExpense;

    // Breakdown by category
    const categoryBreakdown = {};
    transactions
      .filter((t) => t.type === "expense")
      .forEach((t) => {
        categoryBreakdown[t.category] = (categoryBreakdown[t.category] || 0) + t.amount;
      });

    // Monthly trend (last 6 months)
    const now = new Date();
    const monthlyTrend = [];
    for (let i = 5; i >= 0; i--) {
      const month = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const nextMonth = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);

      const monthTxns = transactions.filter((t) => {
        const d = new Date(t.date);
        return d >= month && d < nextMonth;
      });

      const income = monthTxns
        .filter((t) => t.type === "income")
        .reduce((sum, t) => sum + t.amount, 0);

      const expense = monthTxns
        .filter((t) => t.type === "expense")
        .reduce((sum, t) => sum + t.amount, 0);

      monthlyTrend.push({
        month: month.toLocaleString("default", { month: "short", year: "numeric" }),
        income,
        expense,
        savings: income - expense,
      });
    }

    res.json({
      success: true,
      data: {
        totalIncome,
        totalExpense,
        totalSavings,
        categoryBreakdown,
        monthlyTrend,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get wallet info
// @route   GET /api/wallet
// @access  Private
const getWallet = async (req, res, next) => {
  try {
    const transactions = await Transaction.find({ userId: req.user._id });

    const balance = transactions.reduce((acc, t) => {
      return t.type === "income" ? acc + t.amount : acc - t.amount;
    }, 0);

    const recentActivity = await Transaction.find({ userId: req.user._id })
      .sort({ date: -1 })
      .limit(5);

    // Current month stats
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthlyTxns = transactions.filter((t) => new Date(t.date) >= startOfMonth);

    const monthlyIncome = monthlyTxns
      .filter((t) => t.type === "income")
      .reduce((sum, t) => sum + t.amount, 0);

    const monthlyExpense = monthlyTxns
      .filter((t) => t.type === "expense")
      .reduce((sum, t) => sum + t.amount, 0);

    res.json({
      success: true,
      data: {
        balance,
        recentActivity,
        thisMonth: {
          income: monthlyIncome,
          expense: monthlyExpense,
          savings: monthlyIncome - monthlyExpense,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get budget data (transactions grouped by date + monthly total)
// @route   GET /api/budget
// @access  Private
const getBudget = async (req, res, next) => {
  try {
    const now = new Date();
    const { month = now.getMonth() + 1, year = now.getFullYear() } = req.query;

    const startDate = new Date(parseInt(year), parseInt(month) - 1, 1);
    const endDate = new Date(parseInt(year), parseInt(month), 1);

    const transactions = await Transaction.find({
      userId: req.user._id,
      date: { $gte: startDate, $lt: endDate },
    }).sort({ date: -1 });

    // Group by date
    const grouped = {};
    transactions.forEach((t) => {
      const dateKey = new Date(t.date).toISOString().split("T")[0];
      if (!grouped[dateKey]) grouped[dateKey] = [];
      grouped[dateKey].push(t);
    });

    const monthlyTotal = {
      income: transactions
        .filter((t) => t.type === "income")
        .reduce((sum, t) => sum + t.amount, 0),
      expense: transactions
        .filter((t) => t.type === "expense")
        .reduce((sum, t) => sum + t.amount, 0),
    };
    monthlyTotal.savings = monthlyTotal.income - monthlyTotal.expense;

    // Category-wise budget breakdown
    const categoryTotals = {};
    transactions
      .filter((t) => t.type === "expense")
      .forEach((t) => {
        categoryTotals[t.category] = (categoryTotals[t.category] || 0) + t.amount;
      });

    res.json({
      success: true,
      data: {
        month: startDate.toLocaleString("default", { month: "long", year: "numeric" }),
        groupedByDate: grouped,
        monthlyTotal,
        categoryTotals,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get savings streak data
// @route   GET /api/streaks
// @access  Private
const getStreaks = async (req, res, next) => {
  try {
    const transactions = await Transaction.find({ userId: req.user._id });

    const now = new Date();
    const streakData = [];
    let currentStreak = 0;
    let longestStreak = 0;
    let tempStreak = 0;

    for (let i = 11; i >= 0; i--) {
      const month = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const nextMonth = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);

      const monthTxns = transactions.filter((t) => {
        const d = new Date(t.date);
        return d >= month && d < nextMonth;
      });

      const income = monthTxns
        .filter((t) => t.type === "income")
        .reduce((sum, t) => sum + t.amount, 0);

      const expense = monthTxns
        .filter((t) => t.type === "expense")
        .reduce((sum, t) => sum + t.amount, 0);

      const saved = income > 0 && income > expense;

      if (saved) {
        tempStreak++;
        longestStreak = Math.max(longestStreak, tempStreak);
      } else {
        tempStreak = 0;
      }

      streakData.push({
        month: month.toLocaleString("default", { month: "short", year: "numeric" }),
        income,
        expense,
        savings: income - expense,
        saved,
      });
    }

    // Current streak = trailing consecutive saved months
    for (let i = streakData.length - 1; i >= 0; i--) {
      if (streakData[i].saved) {
        currentStreak++;
      } else {
        break;
      }
    }

    const totalSavedMonths = streakData.filter((m) => m.saved).length;

    res.json({
      success: true,
      data: {
        currentStreak,
        longestStreak,
        totalSavedMonths,
        monthlyBreakdown: streakData,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getTransactions,
  createTransaction,
  getSummary,
  getWallet,
  getBudget,
  getStreaks,
};
