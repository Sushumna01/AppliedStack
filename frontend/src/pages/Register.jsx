
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";
import "./Auth.css";

function Register() {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [loading, setLoading] = useState(false);

    const navigate = useNavigate();

    async function handleSubmit(event) {
        event.preventDefault();

        setError("");
        setSuccess("");

        if (password !== confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        if (password.length < 6) {
            setError("Password must contain at least 6 characters.");
            return;
        }

        setLoading(true);

        try {
            const response = await api.post("/auth/register", {
                name,
                email,
                password
            });

            setSuccess(
                response.data.message || "Registration successful!"
            );

            setTimeout(() => {
                navigate("/login");
            }, 1200);

        } catch (err) {
            console.error("Registration failed:", err);

            setError(
                err.response?.data?.message ||
                "Registration failed. Please try again."
            );
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="auth-page">

            {/* LEFT: REGISTRATION FORM */}
            <section className="login-left">

                <Link to="/login" className="auth-logo">
                    <span className="logo-symbol">◆</span>
                    <span>AppliedStack</span>
                </Link>

                <div className="login-content register-content">

                    <div className="login-heading">
                        <h1>Create your account</h1>
                        <p>
                            Join AppliedStack and start organizing your
                            career journey.
                        </p>
                    </div>

                    {/* SOCIAL SIGNUP */}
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

                    {/* REGISTRATION FORM */}
                    <form onSubmit={handleSubmit} className="login-form">

                        <div className="login-field">
                            <label htmlFor="name">Full name</label>

                            <input
                                id="name"
                                type="text"
                                placeholder="Enter your full name"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                required
                                minLength={2}
                            />
                        </div>

                        <div className="login-field">
                            <label htmlFor="register-email">
                                Email address
                            </label>

                            <input
                                id="register-email"
                                type="email"
                                placeholder="Enter your email address"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                            />
                        </div>

                        <div className="login-field">
                            <label htmlFor="register-password">
                                Password
                            </label>

                            <input
                                id="register-password"
                                type="password"
                                placeholder="Create a password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                                minLength={6}
                            />
                        </div>

                        <div className="login-field">
                            <label htmlFor="confirm-password">
                                Confirm password
                            </label>

                            <input
                                id="confirm-password"
                                type="password"
                                placeholder="Re-enter your password"
                                value={confirmPassword}
                                onChange={(e) =>
                                    setConfirmPassword(e.target.value)
                                }
                                required
                            />
                        </div>

                        {error && (
                            <p className="login-error">{error}</p>
                        )}

                        {success && (
                            <p className="register-success">{success}</p>
                        )}

                        <button
                            type="submit"
                            className="continue-button"
                            disabled={loading}
                        >
                            {loading ? "Creating account..." : "Create account"}
                        </button>

                    </form>

                    <p className="signup-prompt">
                        Already have an account?
                        <Link to="/login"> Log in</Link>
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

export default Register;
