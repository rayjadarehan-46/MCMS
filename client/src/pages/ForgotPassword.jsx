import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

export default function ForgotPassword() {
    const navigate = useNavigate();

    const [email, setEmail] = useState("");

    function handleSubmit(e) {
        e.preventDefault();

        navigate("/reset-password", {
            state: {
                email: email.trim().toLowerCase(),
            },
        });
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

                    <h1>Forgot password?</h1>

                    <p className="subheading">
                        Enter your registered email to continue
                        password recovery.
                    </p>

                    <p className="dashboard-note">
                        You must obtain a recovery OTP directly
                        from your mess owner before resetting
                        your password.
                    </p>
                </div>

                <form onSubmit={handleSubmit} className="auth-form">
                    <div className="form-field">
                        <label htmlFor="email">
                            Registered Email Address
                        </label>

                        <input
                            id="email"
                            type="email"
                            placeholder="you@example.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            autoComplete="email"
                            required
                        />
                    </div>

                    <button
                        className="primary-button"
                        type="submit"
                    >
                        Continue to Reset Password
                    </button>
                </form>

                <p className="auth-footer">
                    Remember your password?{" "}
                    <Link to="/login">Sign in</Link>
                </p>
            </section>
        </main>
    );
}
