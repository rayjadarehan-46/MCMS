import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../services/api";


export default function OwnerDashboard() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const [refillCode, setRefillCode] = useState(null);
    const [generating, setGenerating] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);
    const [error, setError] = useState("");

    async function handleGenerateCode() {
        setError("");
        setRefillCode(null);
        setGenerating(true);

        try {
            const data = await apiRequest("/refills/", {
                method: "POST",
            });

            setRefillCode(data.refillCode);
        } catch (err) {
            setError(err.message);
        } finally {
            setGenerating(false);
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
                    <p className="eyebrow">OWNER DASHBOARD</p>
                    <h1>Welcome, {user?.fullName || "Mess Owner"}</h1>
                    <p className="subheading">
                        Manage refill codes and customer accounts.
                    </p>
                </div>

                <section className="owner-action-section">
                    <h2>Generate Refill Code</h2>

                    <p className="subheading">
                        Generate a code that adds 30 meal coupons to a customer's
                        account when redeemed.
                    </p>

                    <button
                        className="primary-button"
                        onClick={handleGenerateCode}
                        disabled={generating}
                    >
                        {generating ? "Generating..." : "Generate Code"}
                    </button>
                </section>

                {error && <div className="form-error">{error}</div>}

                {refillCode && (
                    <section className="refill-code-card">
                        <p className="eyebrow">REFILL CODE GENERATED</p>

                        <h2 className="refill-code-value">
                            {refillCode.code}
                        </h2>

                        <div className="refill-code-details">
                            <div>
                                <span>Coupon Amount</span>
                                <strong>
                                    {refillCode.couponAmount} Coupons
                                </strong>
                            </div>

                            <div>
                                <span>Created At</span>
                                <strong>
                                    {formatDate(refillCode.createdAt)}
                                </strong>
                            </div>

                            <div>
                                <span>Expires At</span>
                                <strong>
                                    {formatDate(refillCode.expiresAt)}
                                </strong>
                            </div>
                        </div>

                        <p className="dashboard-note">
                            Share this code with the customer who purchased the
                            refill.
                        </p>
                    </section>
                )}

                <section className="owner-navigation-section">
                    <h2>Manage Mess</h2>

                    <Link to="/owner/customers" className="btn btn-secondary">
                        View Customers
                    </Link>
                </section>
            </section>

            <footer className="dashboard-footer">
                Digital Mess Coupon Management System
            </footer>
        </main>
    );
}
