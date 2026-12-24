
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../services/api";

export default function OwnerCustomers() {
    const [customers, setCustomers] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [recoveryOtp, setRecoveryOtp] = useState(null);
    const [recoveryLoadingId, setRecoveryLoadingId] = useState("");
    const [recoveryError, setRecoveryError] = useState("");

    useEffect(() => {
        async function fetchCustomers() {
            try {
                const data = await apiRequest("/customers");
                setCustomers(data.customers || []);
            } catch (err) {
                setError(err.message || "Failed to load customers.");
            } finally {
                setLoading(false);
            }
        }

        fetchCustomers();
    }, []);

    const filteredCustomers = customers.filter((customer) => {
        const query = search.toLowerCase();

        return (
            customer.fullName.toLowerCase().includes(query) ||
            customer.email.toLowerCase().includes(query)
        );
    });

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
        return new Date(date).toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
        });
    }

    function RecoveryButton({ customer }) {
        return (
            <button
                type="button"
                className="secondary-button"
                onClick={() => handleGenerateRecoveryOtp(customer)}
                disabled={recoveryLoadingId === customer._id}
            >
                {recoveryLoadingId === customer._id
                    ? "Generating OTP..."
                    : "Generate Recovery OTP"}
            </button>
        );
    }

    return (
        <div className="dashboard-container">
            <div className="owner-customers-header">
                <div>
                    <h1>Customers</h1>
                    <p className="muted-text">
                        View registered customers and their coupon balances.
                    </p>
                </div>

                <Link to="/owner" className="btn btn-secondary">
                    Back to Dashboard
                </Link>
            </div>

            <div className="customers-summary">
                <div className="customers-summary-card">
                    <p className="muted-text">Total Customers</p>
                    <h2>{customers.length}</h2>
                </div>
            </div>

            <div className="customers-card">
                <div className="customers-toolbar">
                    <h2>Customer List</h2>

                    <input
                        type="text"
                        className="customers-search"
                        placeholder="Search name or email..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>

                {loading && (
                    <p className="customers-message">
                        Loading customers...
                    </p>
                )}

                {error && (
                    <p className="error-message">
                        {error}
                    </p>
                )}

                {!loading && !error && customers.length === 0 && (
                    <div className="customers-empty">
                        <h3>No customers registered yet</h3>
                        <p>Registered customers will appear here.</p>
                    </div>
                )}

                {!loading && !error && customers.length > 0 &&
                    filteredCustomers.length === 0 && (
                        <div className="customers-empty">
                            <p>No customers match your search.</p>
                        </div>
                    )}

                {!loading && !error && filteredCustomers.length > 0 && (
                    <>
                        {/* Desktop table */}
                        <div className="customers-table-wrapper customers-desktop-view">
                            <table className="customers-table">
                                <thead>
                                    <tr>
                                        <th>Customer</th>
                                        <th>Email</th>
                                        <th>Coupon Balance</th>
                                        <th>Recovery OTP</th>
                                        <th>Registered</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {filteredCustomers.map((customer) => (
                                        <tr key={customer._id}>
                                            <td className="customer-name">
                                                {customer.fullName}
                                            </td>

                                            <td>{customer.email}</td>

                                            <td>
                                                <span className="customer-balance">
                                                    {customer.couponBalance} coupons
                                                </span>
                                            </td>

                                            <td>
                                                <RecoveryButton customer={customer} />
                                            </td>

                                            <td>{formatDate(customer.createdAt)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Mobile customer cards */}
                        <div className="customers-mobile-view">
                            {filteredCustomers.map((customer) => (
                                <div
                                    className="customer-mobile-card"
                                    key={customer._id}
                                >
                                    <div className="customer-mobile-top">
                                        <div className="customer-mobile-identity">
                                            <h3>{customer.fullName}</h3>
                                            <p>{customer.email}</p>
                                        </div>

                                        <span className="customer-mobile-balance">
                                            {customer.couponBalance}
                                            <small>Coupons</small>
                                        </span>
                                    </div>

                                    <div className="customer-mobile-meta">
                                        <span>Registered</span>
                                        <strong>{formatDate(customer.createdAt)}</strong>
                                    </div>

                                    <div className="customer-mobile-action">
                                        <RecoveryButton customer={customer} />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </>
                )}

                {recoveryError && (
                    <div className="form-error">
                        {recoveryError}
                    </div>
                )}

                {recoveryOtp && (
                    <section className="recovery-otp-card">
                        <p className="eyebrow">CUSTOMER ACCOUNT RECOVERY</p>

                        <h3>{recoveryOtp.customer.fullName}</h3>
                        <p>{recoveryOtp.customer.email}</p>

                        <div className="recovery-otp-value">
                            {recoveryOtp.otp}
                        </div>

                        <p>
                            This OTP expires in 10 minutes and can only be used once.
                        </p>

                        <p className="dashboard-note">
                            Verify the customer's identity in person before giving
                            them this recovery code.
                        </p>

                        <button
                            type="button"
                            className="secondary-button"
                            onClick={() => setRecoveryOtp(null)}
                        >
                            Close
                        </button>
                    </section>
                )}
            </div>
        </div>
    );
}
