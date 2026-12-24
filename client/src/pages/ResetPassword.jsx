
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { apiRequest } from "../services/api";

export default function ResetPassword() {
    const location = useLocation();
    const navigate = useNavigate();

    const [email, setEmail] = useState(
        location.state?.email || ""
    );
    const [otp, setOtp] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [submitting, setSubmitting] = useState(false);

    async function handleSubmit(e) {
        e.preventDefault();

        setError("");
        setSuccess("");

        if (otp.length !== 4) {
            setError("Enter the 4-digit recovery OTP.");
            return;
        }

        if (newPassword !== confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        if (newPassword.length < 8) {
            setError("Password must contain at least 8 characters.");
            return;
        }

        setSubmitting(true);

        try {
            const data = await apiRequest("/password-reset/reset", {
                method: "POST",
                body: JSON.stringify({
                    email: email.trim().toLowerCase(),
                    otp,
                    newPassword,
                }),
            });

            setSuccess(data.message);

            setTimeout(() => {
                navigate("/login", { replace: true });
            }, 1500);
        } catch (err) {
            setError(err.message);
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <main className="auth-page">
            <section className="auth-panel">
                <header className="brand">
                    <div className="brand-mark">M</div>
                    <span>MCMS</span>
                </header>

                <div className="auth-heading">
                    <p className="eyebrow">ACCOUNT RECOVERY</p>
                    <h1>Reset password</h1>
                    <p className="subheading">
                        Enter your recovery OTP and create a new password.
                    </p>
                </div>

                <form onSubmit={handleSubmit} className="auth-form">
                    <div className="form-field">
                        <label htmlFor="email">Email address</label>
                        <input
                            id="email"
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            autoComplete="email"
                            required
                        />
                    </div>

                    <div className="form-field">
                        <label htmlFor="otp">4-digit OTP</label>
                        <input
                            id="otp"
                            type="text"
                            inputMode="numeric"
                            pattern="[0-9]{4}"
                            maxLength={4}
                            placeholder="0000"
                            value={otp}
                            onChange={(e) =>
                                setOtp(e.target.value.replace(/\D/g, "").slice(0, 4))
                            }
                            autoComplete="one-time-code"
                            required
                        />
                    </div>

                    <div className="form-field">
                        <label htmlFor="newPassword">New password</label>
                        <input
                            id="newPassword"
                            type="password"
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            autoComplete="new-password"
                            minLength={8}
                            required
                        />
                    </div>

                    <div className="form-field">
                        <label htmlFor="confirmPassword">Confirm new password</label>
                        <input
                            id="confirmPassword"
                            type="password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            autoComplete="new-password"
                            minLength={8}
                            required
                        />
                    </div>

                    {error && <div className="form-error">{error}</div>}

                    {success && (
                        <div className="form-success">{success}</div>
                    )}

                    <button
                        className="primary-button"
                        disabled={submitting}
                    >
                        {submitting ? "Resetting..." : "Reset Password"}
                    </button>
                </form>

                <p className="auth-footer">
                    <Link to="/forgot-password">Request another OTP</Link>
                </p>
            </section>
        </main>
    );
}
