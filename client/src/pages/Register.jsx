import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Register() {
    const { register } = useAuth();
    const navigate = useNavigate();

    const [fullName, setFullName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [messSlug, setMessSlug] = useState("my-mess");

    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);

    async function handleSubmit(e) {
        e.preventDefault();
        setError("");
        setSubmitting(true);

        try {
            await register(fullName.trim(), email.trim(), password, messSlug.trim());
            navigate("/customer");
        } catch (err) {
            setError(err.message);
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <main className="auth-page">
            <section className="auth-panel register-panel">
                <header className="brand">
                    <div className="brand-mark">M</div>
                    <span>MCMS</span>
                </header>

                <div className="auth-heading">
                    <p className="eyebrow">MESS MANAGEMENT SYSTEM</p>
                    <h1>Create your account</h1>
                    <p className="subheading">
                        Register to access your digital meal coupons.
                    </p>
                </div>

                <form onSubmit={handleSubmit} className="auth-form">
                    <div className="form-field">
                        <label htmlFor="fullName">Full name</label>
                        <input
                            id="fullName"
                            type="text"
                            placeholder="Your full name"
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            autoComplete="name"
                            minLength={2}
                            maxLength={80}
                            required
                        />
                    </div>

                    <div className="form-field">
                        <label htmlFor="email">Email address</label>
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

                    <div className="form-field">
                        <label htmlFor="password">Password</label>
                        <input
                            id="password"
                            type="password"
                            placeholder="At least 8 characters"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            autoComplete="new-password"
                            minLength={8}
                            maxLength={72}
                            required
                        />
                    </div>

                    <div className="form-field">
                        <label htmlFor="messSlug">Mess code</label>
                        <input
                            id="messSlug"
                            type="text"
                            value={messSlug}
                            onChange={(e) => setMessSlug(e.target.value)}
                            placeholder="my-mess"
                            required
                        />
                        <span className="field-hint">
                            Enter your mess code provided by the mess owner.
                        </span>
                    </div>

                    {error && <div className="form-error">{error}</div>}

                    <button className="primary-button" disabled={submitting}>
                        {submitting ? "Creating account..." : "Create account"}
                    </button>
                </form>

                <p className="auth-footer">
                    Already registered? <Link to="/login">Sign in</Link>
                </p>

                <div className="auth-bottom">
                    Digital Mess Coupon Management
                </div>
            </section>
        </main>
    );
}