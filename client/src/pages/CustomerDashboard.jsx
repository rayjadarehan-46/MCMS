
import { useEffect, useState, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../services/api";


export default function CustomerDashboard() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const [balance, setBalance] = useState(user?.couponBalance ?? 0);
    const [redemption, setRedemption] = useState(null);
    const [remainingSeconds, setRemainingSeconds] = useState(0);

    const [redeeming, setRedeeming] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);
    const [error, setError] = useState("");
    const [refillCode, setRefillCode] = useState("");
    const [refilling, setRefilling] = useState(false);
    const [refillMessage, setRefillMessage] = useState("");
    const [refillError, setRefillError] = useState("");
    const [showPasswordModal, setShowPasswordModal] = useState(false);
    const [password, setPassword] = useState("");
    const [redemptionError, setRedemptionError] = useState("");
    const [showRedemptionModal, setShowRedemptionModal] = useState(false);
    const redeemRequestRef = useRef(false);
    const idempotencyKeyRef = useRef(null);

    useEffect(() => {
        if (!redemption?.expiresAt) return;

        function updateTimer() {
            const remaining = Math.max(
                0,
                Math.ceil(
                    (new Date(redemption.expiresAt).getTime() - Date.now()) /
                    1000
                )
            );

            setRemainingSeconds(remaining);
        }

        updateTimer();

        const interval = setInterval(updateTimer, 1000);

        return () => clearInterval(interval);
    }, [redemption]);

    function handleRedeem() {
        setPassword("");
        setRedemptionError("");

        idempotencyKeyRef.current = crypto.randomUUID();

        setShowPasswordModal(true);
    }

    async function handlePasswordConfirm(e) {
        e.preventDefault();

        // Prevent multiple submissions, including rapid double-clicks.
        if (redeemRequestRef.current) return;

        redeemRequestRef.current = true;
        setRedeeming(true);
        setRedemptionError("");

        try {
            const data = await apiRequest("/meal-redemptions/", {
                method: "POST",
                body: JSON.stringify({
                    idempotencyKey: idempotencyKeyRef.current,
                    password,
                }),
            });

            setRedemption(data.redemption);
            setBalance(data.redemption.newBalance);

            setShowPasswordModal(false);
            setShowRedemptionModal(true);
            setPassword("");

            // Redemption succeeded; next attempt gets a new key.
            idempotencyKeyRef.current = null;
        } catch (error) {
            setRedemptionError(error.message);
        } finally {
            redeemRequestRef.current = false;
            setRedeeming(false);
        }
    }
    async function handleRefill() {
        setRefillMessage("");
        setRefillError("");

        if (!refillCode.trim()) {
            setRefillError("Please enter a refill code.");
            return;
        }

        setRefilling(true);

        try {
            const data = await apiRequest("/refills/redeem", {
                method: "POST",
                body: JSON.stringify({
                    code: refillCode.trim(),
                }),
            });

            // Fetch the updated balance from backend
            const balanceData = await apiRequest("/auth/me");

            setBalance(balanceData.user.couponBalance ?? 0);
            setRefillCode("");

            setRefillMessage(
                data.message || "Refill successful! 30 coupons added."
            );
        } catch (err) {
            setRefillError(err.message);
        } finally {
            setRefilling(false);
        }
    }

    async function handleLogout() {
        setError("");
        setLoggingOut(true);

        try {
            await logout();
            navigate("/login", { replace: true });
        } catch (err) {
            setError(err.message);
            setLoggingOut(false);
        }
    }
    async function handleGenerateRecoveryOtp(customer) {
        setRecoveryError("");
        setRecoveryOtp(null);
        setRecoveryLoadingId(customer._id);

        try {
            const data = await apiRequest(
                `/password-reset/owner/${customer._id}`,
                {
                    method: "POST",
                }
            );

            setRecoveryOtp(data);
        } catch (err) {
            setRecoveryError(err.message);
        } finally {
            setRecoveryLoadingId("");
        }
    }

    function formatTime(seconds) {
        const minutes = Math.floor(seconds / 60);
        const remaining = seconds % 60;

        return `${String(minutes).padStart(2, "0")}:${String(
            remaining
        ).padStart(2, "0")}`;
    }

    function formatDate(date) {
        return new Date(date).toLocaleString("en-IN", {
            dateStyle: "medium",
            timeStyle: "short",
        });
    }

    return (
        <main className="dashboard-page">
            <header className="dashboard-header">
                <div className="brand">
                    <div className="brand-mark">M</div>
                    <span>Digital Mess</span>
                </div>

                <button
                    className="logout-button"
                    onClick={handleLogout}
                    disabled={loggingOut}
                >
                    {loggingOut ? "Logging out..." : "Logout"}
                </button>
            </header>

            <section className="dashboard-content">
                <div className="dashboard-heading">
                    <p className="eyebrow">CUSTOMER DASHBOARD</p>
                    <h1>Welcome, {user?.fullName || "Customer"}</h1>
                    <p className="subheading">
                        Manage your meal coupons and redemptions.
                    </p>
                </div>

                <section className="balance-section">
                    <p className="balance-label">Available Meal Coupons</p>

                    <h2 className="coupon-balance">{balance}</h2>

                    <p className="balance-description">
                        Coupons available in your account
                    </p>

                    <button
                        className="primary-button redeem-button"
                        onClick={handleRedeem}
                        disabled={redeeming || balance < 1}
                    >
                        {redeeming ? "Processing..." : "Redeem a Meal"}
                    </button>

                    {balance < 1 && (
                        <p className="dashboard-note">
                            You don't have enough coupons to redeem a meal.
                        </p>
                    )}
                </section>
                <section className="refill-section">
                    <h2>Refill Coupons</h2>

                    <p className="subheading">
                        Enter the refill code provided by your mess owner to add 30 coupons.
                    </p>

                    <form
                        className="refill-form"
                        onSubmit={(e) => {
                            e.preventDefault();
                            handleRefill();
                        }}
                    >
                        <input
                            type="text"
                            placeholder="Enter refill code"
                            value={refillCode}
                            onChange={(e) => setRefillCode(e.target.value)}
                            disabled={refilling}
                        />

                        <button
                            type="submit"
                            className="primary-button"
                            disabled={refilling || !refillCode.trim()}
                        >
                            {refilling ? "Refilling..." : "Refill Coupons"}
                        </button>
                    </form>

                    {refillMessage && (
                        <div className="success-message">
                            {refillMessage}
                        </div>
                    )}

                    {refillError && (
                        <div className="form-error">
                            {refillError}
                        </div>
                    )}
                </section>

                {error && <div className="form-error">{error}</div>}

                {redemption && (
                    <section className="redemption-card">
                        <div className="redemption-card-header">
                            <h2>Meal Redemption Confirmation</h2>

                            <span
                                className={
                                    remainingSeconds > 0
                                        ? "redemption-status pending"
                                        : "redemption-status expired"
                                }
                            >
                                {remainingSeconds > 0
                                    ? "PENDING"
                                    : "EXPIRED"}
                            </span>
                        </div>

                        <p className="redemption-message">
                            {remainingSeconds > 0
                                ? "Show this confirmation to the mess owner."
                                : "This confirmation has expired. Check your history if needed."}
                        </p>

                        <div className="redemption-details">
                            <div>
                                <span>Customer</span>
                                <strong>{redemption.customerName}</strong>
                            </div>

                            <div>
                                <span>Redeemed At</span>
                                <strong>
                                    {formatDate(redemption.redeemedAt)}
                                </strong>
                            </div>

                            <div>
                                <span>Coupons Deducted</span>
                                <strong>1</strong>
                            </div>

                            <div>
                                <span>Remaining Balance</span>
                                <strong>{redemption.newBalance ?? balance}</strong>
                            </div>

                            <div>
                                <span>Redemption ID</span>
                                <strong className="redemption-id">
                                    {redemption.redemptionId}
                                </strong>
                            </div>
                        </div>

                        {remainingSeconds > 0 && (
                            <div className="redemption-timer">
                                <span>Confirmation expires in</span>
                                <strong>{formatTime(remainingSeconds)}</strong>
                            </div>
                        )}
                    </section>
                )}

                <div className="dashboard-actions">
                    <Link to="/customer/history" className="secondary-button">
                        View Transaction History
                    </Link>
                </div>
            </section>
            {showPasswordModal && (
                <div className="modal-overlay">
                    <section className="password-modal">
                        <h2>Confirm Meal Redemption</h2>

                        <p className="subheading">
                            Enter your account password to redeem 1 meal coupon.
                        </p>

                        <form onSubmit={handlePasswordConfirm}>
                            <div className="form-field">
                                <label htmlFor="redeem-password">
                                    Account Password
                                </label>

                                <input
                                    id="redeem-password"
                                    type="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="Enter your password"
                                    required
                                    autoFocus
                                />
                            </div>
                            <div className="forgot-password-link">
                                <Link to="/forgot-password">
                                    Forgot password?
                                </Link>
                            </div>

                            {redemptionError && (
                                <div className="form-error">
                                    {redemptionError}
                                </div>
                            )}

                            <button
                                className="primary-button"
                                type="submit"
                                disabled={redeeming || !password}
                            >
                                {redeeming ? "Verifying..." : "Confirm Redemption"}
                            </button>

                            <button
                                className="secondary-button"
                                type="button"
                                onClick={() => {
                                    setShowPasswordModal(false);
                                    idempotencyKeyRef.current = null;
                                }}
                                disabled={redeeming}
                            >
                                Cancel
                            </button>
                        </form>
                    </section>
                </div>
            )}
            {showRedemptionModal && redemption && (
                <div className="modal-overlay">
                    <section className="redemption-popup">
                        <div className="redemption-popup-top">
                            <p className="eyebrow">MEAL REDEMPTION SUCCESSFUL</p>
                            <span className="redemption-status pending">
                                PENDING
                            </span>
                        </div>

                        <h2 className="redemption-popup-name">
                            {redemption.customerName}
                        </h2>

                        <p className="redemption-popup-label">
                            Customer Name
                        </p>

                        <div className="redemption-popup-date">
                            {new Date(redemption.redeemedAt).toLocaleDateString(
                                "en-IN",
                                {
                                    day: "2-digit",
                                    month: "long",
                                    year: "numeric",
                                }
                            )}
                        </div>

                        <div className="redemption-popup-time">
                            {new Date(redemption.redeemedAt).toLocaleTimeString(
                                "en-IN",
                                {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                    second: "2-digit",
                                }
                            )}
                        </div>

                        <p className="redemption-popup-label">
                            Redemption Date & Time
                        </p>

                        <div className="redemption-popup-countdown">
                            {formatTime(remainingSeconds)}
                        </div>

                        <p className="redemption-popup-label">
                            Confirmation expires in
                        </p>

                        <div className="redemption-popup-warning">
                            Show this confirmation to your mess owner.
                            One coupon has been deducted.
                        </div>

                        <button
                            className="primary-button"
                            onClick={() => setShowRedemptionModal(false)}
                        >
                            Close Confirmation
                        </button>
                    </section>
                </div>
            )}
            <footer className="dashboard-footer">
                Digital Mess Coupon Management System
            </footer>
        </main>
    );
}
