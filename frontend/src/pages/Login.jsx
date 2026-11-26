
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import "./Auth.css";

function Login() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const { login } = useAuth();
    const navigate = useNavigate();

    async function handleSubmit(event) {
        event.preventDefault();
        setError("");
        setLoading(true);

        try {
            const response = await api.post("/auth/login", {
                email,
                password
            });

            login(response.data.token);
            navigate("/dashboard", { replace: true });
        } catch (err) {
            console.error("Login failed:", err);
            setError(
                err.response?.data?.message ||
                "Unable to login. Please check your credentials."
            );
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="auth-page">

            {/* LEFT: LOGIN FORM */}
            <section className="login-left">

                <Link to="/login" className="auth-logo">
                    <span className="logo-symbol">◆</span>
                    <span>AppliedStack</span>
                </Link>

                <div className="login-content">

                    <div className="login-heading">
                        <h1>Welcome to AppliedStack</h1>
                        <p>Sign in or create an account to start tracking.</p>
                    </div>

                    <div className="social-login">
                        <button type="button" className="social-button">
                            <span className="google-icon">G</span>
                            Continue with Google
                        </button>

                        <button type="button" className="social-button">
                            <span className="linkedin-icon">in</span>
                            Continue with LinkedIn
                        </button>
                    </div>

                    <div className="or-divider">
                        <span></span>
                        <p>or</p>
                        <span></span>
                    </div>

                    <form onSubmit={handleSubmit} className="login-form">

                        <div className="login-field">
                            <label htmlFor="email">Email address</label>
                            <input
                                id="email"
                                type="email"
                                placeholder="Email address"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                            />
                        </div>

                        <div className="login-field">
                            <div className="password-label">
                                <label htmlFor="password">Password</label>
                                <button
                                    type="button"
                                    className="forgot-password"
                                    onClick={() => setError(
                                        "Please contact support to reset your password."
                                    )}
                                >
                                    Forgot password?
                                </button>
                            </div>

                            <input
                                id="password"
                                type="password"
                                placeholder="Password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                            />
                        </div>

                        {error && (
                            <p className="login-error">{error}</p>
                        )}

                        <button
                            type="submit"
                            className="continue-button"
                            disabled={loading}
                        >
                            {loading ? "Signing in..." : "Continue"}
                        </button>

                    </form>

                    <p className="signup-prompt">
                        Don't have an account?
                        <Link to="/register"> Sign up</Link>
                    </p>

                </div>

                <p className="login-copyright">
                    © 2026 AppliedStack
                </p>

            </section>

            {/* RIGHT: PRODUCT PREVIEW */}
            <section className="login-right">

                <div className="preview-download" aria-hidden="true">
                    ↓
                </div>

                <div className="preview-content">

                    <h2>Keep your search on track.</h2>

                    <div className="preview-window">

                        <div className="preview-topbar">
                            <div className="window-dots">
                                <span></span>
                                <span></span>
                                <span></span>
                            </div>

                            <div className="window-controls">
                                <span>⊞</span>
                                <span>♧</span>
                                <span className="mini-avatar">A</span>
                            </div>
                        </div>

                        <div className="preview-board">

                            {/* APPLIED COLUMN */}
                            <div className="preview-column applied-column">
                                <h3>Applied</h3>

                                <div className="preview-job">
                                    <div className="job-heading">
                                        <span className="company-logo stripe">S</span>
                                        <div>
                                            <strong>Software Engineer</strong>
                                            <small>at Stripe</small>
                                        </div>
                                    </div>
                                    <span className="job-tag">Applied</span>
                                </div>

                                <div className="preview-job">
                                    <div className="job-heading">
                                        <span className="company-logo figma">F</span>
                                        <div>
                                            <strong>UX Designer</strong>
                                            <small>at Figma</small>
                                        </div>
                                    </div>
                                    <span className="job-tag">Applied</span>
                                </div>

                                <div className="preview-job">
                                    <div className="job-heading">
                                        <span className="company-logo stripe">S</span>
                                        <div>
                                            <strong>Software Engineer</strong>
                                            <small>at Stripe</small>
                                        </div>
                                    </div>
                                    <span className="job-tag blue-tag">Tag</span>
                                </div>
                            </div>

                            {/* INTERVIEW COLUMN */}
                            <div className="preview-column interview-column">
                                <h3>Interview</h3>

                                <div className="preview-job">
                                    <div className="job-heading">
                                        <span className="company-logo vercel">▲</span>
                                        <div>
                                            <strong>Frontend Developer</strong>
                                            <small>at Vercel</small>
                                        </div>
                                    </div>
                                    <span className="job-tag orange-tag">
                                        Interview
                                    </span>
                                    <small className="job-date">
                                        Scheduled Sep 10 PM
                                    </small>
                                </div>

                                <div className="preview-job">
                                    <div className="job-heading">
                                        <span className="company-logo vercel">▲</span>
                                        <div>
                                            <strong>Frontend Developer</strong>
                                            <small>at Vercel</small>
                                        </div>
                                    </div>
                                    <span className="job-tag orange-tag">
                                        Interview
                                    </span>
                                    <small className="job-date">
                                        Scheduled Sep 18 PM
                                    </small>
                                </div>
                            </div>

                            {/* OFFER COLUMN */}
                            <div className="preview-column offer-column">
                                <h3>Offer</h3>

                                <div className="preview-job">
                                    <div className="job-heading">
                                        <span className="company-logo airbnb">A</span>
                                        <div>
                                            <strong>Product Manager</strong>
                                            <small>at Airbnb</small>
                                        </div>
                                    </div>
                                    <span className="job-tag green-tag">
                                        Offer received
                                    </span>
                                </div>
                            </div>

                        </div>
                    </div>
                </div>

                <div className="preview-bottom-button" aria-hidden="true">
                    ↓
                </div>

            </section>
        </div>
    );
}

export default Login;
