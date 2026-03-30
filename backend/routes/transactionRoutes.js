const express = require("express");
const router = express.Router();
const {
  getTransactions,
  createTransaction,
  getSummary,
  getWallet,
  getBudget,
  getStreaks,
} = require("../controllers/transactionController");
const { protect } = require("../middleware/authMiddleware");

// All routes are protected
router.use(protect);

router.route("/transactions").get(getTransactions).post(createTransaction);

router.get("/summary", getSummary);
router.get("/wallet", getWallet);
router.get("/budget", getBudget);
router.get("/streaks", getStreaks);

module.exports = router;
