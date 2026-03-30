/**
 * Autopilot - Shared App Logic & API Client
 * Backend: http://localhost:5001/api
 */

const API_BASE = 'http://localhost:5001/api';

// ─── Auth Helpers ─────────────────────────────────────────────────────────────

function getToken() {
    return localStorage.getItem('autopilot_token');
}

function setToken(token) {
    localStorage.setItem('autopilot_token', token);
}

function clearSession() {
    localStorage.removeItem('autopilot_token');
    localStorage.removeItem('userData');
}

function isLoggedIn() {
    return !!getToken();
}

// ─── API Fetch Wrapper ────────────────────────────────────────────────────────

async function apiFetch(path, options = {}) {
    const token = getToken();
    const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Request failed');
    return data.data;
}

// ─── Redirect Logic ───────────────────────────────────────────────────────────

const isOnboarding = window.location.href.includes('onboarding.html');
const isLogin = window.location.href.includes('login.html');

if (!isLoggedIn() && !isOnboarding && !isLogin) {
    const prefix = window.location.href.includes('features/') ? '../onboarding/onboarding.html' : 'features/onboarding/onboarding.html';
    window.location.href = prefix;
}

// ─── Local userData Cache (fallback for rendering before API returns) ─────────

let userData = JSON.parse(localStorage.getItem('userData')) || {
    name: '',
    netWorth: 0,
    dailyChange: 0,
    monthlyIncome: 0,
    monthlySavings: 0,
    walletBalance: 0,
    recentActivity: [],
    walletActivity: [],
    emergencyFundProgress: 0,
    emergencyFundTarget: 500000
};

function saveUserData() {
    localStorage.setItem('userData', JSON.stringify(userData));
}

// ─── Formatting Utils ─────────────────────────────────────────────────────────

function formatINR(amount) {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0
    }).format(amount || 0);
}

function categoryIcon(category) {
    const icons = {
        'Food': 'restaurant',
        'Travel': 'flight_takeoff',
        'Shopping': 'shopping_cart',
        'Bills': 'receipt_long',
        'Health': 'favorite',
        'Others': 'category'
    };
    return icons[category] || 'category';
}

function timeAgo(dateStr) {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

// ─── Dashboard Renderer ───────────────────────────────────────────────────────

function renderDashboard() {
    const welcome = document.getElementById('dash-welcome');
    if (welcome) welcome.innerText = `Namaste, ${userData.name || 'Friend'} 👋`;

    const networth = document.getElementById('dash-networth');
    if (networth) networth.innerText = formatINR(userData.netWorth);

    const change = document.getElementById('dash-change');
    if (change) change.innerText = `+${formatINR(userData.dailyChange)} (This Month)`;

    const income = document.getElementById('dash-income');
    if (income) income.innerText = formatINR(userData.monthlyIncome);

    const savings = document.getElementById('dash-savings');
    if (savings) savings.innerText = formatINR(userData.monthlySavings);

    const activityContainer = document.getElementById('dash-activity');
    if (activityContainer && userData.recentActivity.length > 0) {
        activityContainer.innerHTML = userData.recentActivity.slice(0, 4).map(item => `
            <div class="flex items-center justify-between p-4 bg-surface-container rounded-xl hover:bg-surface-container-high transition-colors">
                <div class="flex items-center gap-4">
                    <div class="w-12 h-12 rounded-full bg-surface-container-highest flex items-center justify-center">
                        <span class="material-symbols-outlined text-[#C8B3F6]">${item.icon || categoryIcon(item.category)}</span>
                    </div>
                    <div>
                        <p class="text-white font-bold">${item.title}</p>
                        <p class="text-on-surface-variant text-xs">${item.category} • ${item.time || timeAgo(item.date)}</p>
                    </div>
                </div>
                <p class="${item.amount < 0 || item.type === 'expense' ? 'text-white' : 'text-primary'} font-bold font-headline">
                    ${item.type === 'expense' || item.amount < 0 ? '-' : '+'}${formatINR(Math.abs(item.amount))}
                </p>
            </div>
        `).join('');
    }

    const vaultProgress = document.getElementById('dash-vault-progress');
    if (vaultProgress) vaultProgress.style.width = `${userData.emergencyFundProgress}%`;

    const vaultText = document.getElementById('dash-vault-text');
    if (vaultText) vaultText.innerText = `Your emergency fund is ${userData.emergencyFundProgress}% of its target (${formatINR(userData.emergencyFundTarget)}).`;
}

// ─── Live Dashboard Data Fetch ────────────────────────────────────────────────

async function loadDashboardData() {
    if (!isLoggedIn()) return;
    try {
        // Load user profile + summary + wallet in parallel
        const [profile, summary, wallet] = await Promise.all([
            apiFetch('/auth/me').catch(() => null),
            apiFetch('/summary').catch(() => null),
            apiFetch('/wallet').catch(() => null),
        ]);

        if (profile) {
            userData.name = profile.name;

            // ✅ Use the exact income & expenses the user entered at onboarding
            const registeredIncome   = profile.monthlyIncome   || 0;
            const registeredExpenses = profile.monthlyExpenses  || 0;

            userData.monthlyIncome = registeredIncome;

            // Expenses shown NEVER exceed income
            const cappedExpenses = Math.min(registeredExpenses, registeredIncome);
            userData.monthlyExpenses = cappedExpenses;

            // Savings = income − capped expenses (always ≥ 0)
            userData.monthlySavings = Math.max(0, registeredIncome - cappedExpenses);
        }

        if (summary) {
            // dailyChange uses current month's actual savings from wallet.thisMonth
            // (set below when wallet loads, fallback to trend)
            const trend = summary.monthlyTrend;
            if (trend && trend.length > 0) {
                const latest = trend[trend.length - 1];
                const cap = userData.monthlyIncome || Infinity;
                // Use registered savings as baseline, actual txn savings as reference
                userData.dailyChange = Math.max(0, Math.min(latest.savings || userData.monthlySavings, cap));
            }
        }

        if (wallet) {
            // Wallet balance = actual running total from transactions
            userData.walletBalance = Math.max(0, wallet.balance);
            userData.netWorth = userData.walletBalance; // liquid net worth
            // ✅ Use actual current-month savings from transactions (capped at registered income)
            if (wallet.thisMonth) {
                const monthSavings = wallet.thisMonth.savings;
                const cap = userData.monthlyIncome || Infinity;
                userData.dailyChange = Math.max(0, Math.min(monthSavings, cap));
            }
            const serverActivity = (wallet.recentActivity || []).map(t => ({
                ...t,
                icon: categoryIcon(t.category),
                time: timeAgo(t.date)
            }));

            // ✅ Preserve local-only transactions (mock payments)
            const localOnly = (userData.recentActivity || []).filter(t => t.isLocal);

            // Merge: Local first (most recent mock), then server activity
            // Limit to 50 items total
            userData.recentActivity = [...localOnly, ...serverActivity].slice(0, 50);
        }

        userData.emergencyFundProgress = Math.min(
            100,
            Math.round((userData.walletBalance / (userData.emergencyFundTarget || 500000)) * 100)
        );
        saveUserData();
        renderDashboard();
    } catch (e) {
        console.error('Dashboard data load failed:', e);
        renderDashboard();
    }
}

// ─── Global Nav Handlers ──────────────────────────────────────────────────────

function handleInvest() {
    alert('Redirecting to Investment Portal...');
}

function handleAddExpense() {
    const prefix = window.location.href.includes('features/') ? '../payment/payment.html' : 'features/payment/payment.html';
    window.location.href = prefix;
}

function navigateTo(path) {
    window.location.href = path;
}

function logout() {
    clearSession();
    window.location.href = window.location.href.includes('features/') ? '../onboarding/onboarding.html' : 'features/onboarding/onboarding.html';
}
