
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../services/api";

export default function TransactionHistory() {
    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        async function fetchTransactions() {
            try {
                const data = await apiRequest("/transactions/my");

                setTransactions(
                    Array.isArray(data.transactions)
                        ? data.transactions
                        : Array.isArray(data)
                        ? data
                        : []
                );
            } catch (err) {
                setError(err.message || "Failed to load transaction history.");
            } finally {
                setLoading(false);
            }
        }

        fetchTransactions();
    }, []);

    function formatDate(date) {
        return new Date(date).toLocaleString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
    }

    function getTransactionLabel(type) {
        if (type === "REFILL") return "Coupon Refill";
        if (type === "REDEMPTION") return "Meal Redemption";
        return type || "Transaction";
    }

    function formatAmount(amount) {
        const value = Number(amount);

        if (Number.isNaN(value)) return amount;

        return `${value > 0 ? "+" : ""}${value} coupons`;
    }

    return (
        <div className="dashboard-container">
            <div className="history-header">
                <div>
                    <h1>Transaction History</h1>
                    <p className="muted-text">
                        View all your coupon refills and meal redemptions.
                    </p>
                </div>

                <Link to="/customer" className="btn btn-secondary">
                    Back to Dashboard
                </Link>
            </div>

            <div className="history-card">
                {loading && (
                    <p className="history-message">
                        Loading transaction history...
                    </p>
                )}

                {error && (
                    <p className="error-message">
                        {error}
                    </p>
                )}

                {!loading && !error && transactions.length === 0 && (
                    <div className="history-empty">
                        <h3>No transactions yet</h3>
                        <p>
                            Your coupon refills and meal redemptions
                            will appear here.
                        </p>
                    </div>
                )}

                {!loading && !error && transactions.length > 0 && (
                    <div className="history-list">
                        {transactions.map((transaction) => (
                            <div
                                className="history-item"
                                key={transaction._id || transaction.id}
                            >
                                <div className="history-item-info">
                                    <h3>
                                        {getTransactionLabel(transaction.type)}
                                    </h3>

                                    <p className="muted-text">
                                        {formatDate(transaction.createdAt)}
                                    </p>

                                    <p className="history-balance">
                                        Balance after transaction:{" "}
                                        <strong>
                                            {transaction.balanceAfter} coupons
                                        </strong>
                                    </p>
                                </div>

                                <div
                                    className={`history-amount ${
                                        Number(transaction.amount) > 0
                                            ? "amount-positive"
                                            : "amount-negative"
                                    }`}
                                >
                                    {formatAmount(transaction.amount)}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
