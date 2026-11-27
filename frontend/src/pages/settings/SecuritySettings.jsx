import { useEffect, useMemo, useState } from "react";
import api from "../../services/api";
import "./Settings.css";

function EyeIcon({ visible }) {
    if (visible) {
        return (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                <line x1="1" y1="1" x2="23" y2="23" />
            </svg>
        );
    }

    return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
            <circle cx="12" cy="12" r="3" />
        </svg>
    );
}

function evaluatePasswordStrength(password) {
    const checks = {
        minLength: password.length >= 8,
        uppercase: /[A-Z]/.test(password),
        lowercase: /[a-z]/.test(password),
        number: /[0-9]/.test(password),
        special: /[^A-Za-z0-9]/.test(password)
    };

    const score = Object.values(checks).filter(Boolean).length;

    let level = "weak";
    let label = "Weak";
    let segments = 1;

    if (score >= 5) {
        level = "strong";
        label = "Strong";
        segments = 4;
    } else if (score === 4) {
        level = "good";
        label = "Good";
        segments = 3;
    } else if (score >= 2) {
        level = "fair";
        label = "Fair";
        segments = 2;
    }

    return {
        checks,
        score,
        level,
        label,
        segments,
        isStrongEnough: score === 5
    };
}

function SecuritySettings() {
    const [registeredEmail, setRegisteredEmail] = useState("");
    const [emailLoading, setEmailLoading] = useState(true);

    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    const [showPasswords, setShowPasswords] = useState({
        current: false,
        next: false,
        confirm: false
    });

    const [saving, setSaving] = useState(false);
    const [fieldErrors, setFieldErrors] = useState({});
    const [statusMessage, setStatusMessage] = useState({ type: "", text: "" });

    useEffect(() => {
        let active = true;

        async function loadRegisteredEmail() {
            try {
                const response = await api.get("/settings/profile");
                if (!active) return;
                setRegisteredEmail(response.data.profile?.email || "");
            } catch {
                if (!active) return;
                setRegisteredEmail("");
            } finally {
                if (active) {
                    setEmailLoading(false);
                }
            }
        }

        loadRegisteredEmail();

        return () => {
            active = false;
        };
    }, []);

    const strength = useMemo(
        () => evaluatePasswordStrength(newPassword),
        [newPassword]
    );

    const toggleVisibility = (key) => {
        setShowPasswords((prev) => ({ ...prev, [key]: !prev[key] }));
    };

    const clearFieldError = (field) => {
        if (fieldErrors[field]) {
            setFieldErrors((prev) => ({ ...prev, [field]: "" }));
        }
        if (statusMessage.text) {
            setStatusMessage({ type: "", text: "" });
        }
    };

    const validateForm = () => {
        const errors = {};

        if (!currentPassword) {
            errors.currentPassword = "Current password is required.";
        }

        if (!newPassword) {
            errors.newPassword = "New password is required.";
        } else if (!strength.isStrongEnough) {
            errors.newPassword =
                "New password must meet all strength requirements below.";
        } else if (currentPassword && newPassword === currentPassword) {
            errors.newPassword =
                "New password must be different from your current password.";
        }

        if (!confirmPassword) {
            errors.confirmPassword = "Please confirm your new password.";
        } else if (newPassword !== confirmPassword) {
            errors.confirmPassword = "Confirm password does not match new password.";
        }

        setFieldErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setStatusMessage({ type: "", text: "" });

        if (!validateForm()) {
            setStatusMessage({
                type: "error",
                text: "Please fix the password validation errors below."
            });
            return;
        }

        try {
            setSaving(true);
            const response = await api.put("/settings/password", {
                currentPassword,
                newPassword,
                confirmPassword
            });

            setCurrentPassword("");
            setNewPassword("");
            setConfirmPassword("");
            setFieldErrors({});
            setShowPasswords({ current: false, next: false, confirm: false });
            setStatusMessage({
                type: "success",
                text: response.data.message || "Password updated successfully."
            });
        } catch (err) {
            setStatusMessage({
                type: "error",
                text:
                    err.response?.data?.message ||
                    "Unable to update password. Please verify your current password."
            });
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="settings-page">
            <header className="settings-header">
                <div>
                    <span className="settings-breadcrumb">Settings / Security</span>
                    <h1>Security Settings</h1>
                    <p>Review your account email and keep your password strong and secure.</p>
                </div>
            </header>

            <div className="settings-stack">
                {statusMessage.text && (
                    <div
                        className={`settings-alert ${statusMessage.type}`}
                        role={statusMessage.type === "error" ? "alert" : "status"}
                    >
                        <span>{statusMessage.text}</span>
                    </div>
                )}

                {/* ACCOUNT EMAIL CARD (DISPLAY-ONLY) */}
                <section className="settings-card">
                    <div className="settings-card-header">
                        <div>
                            <h2>Account Identity</h2>
                            <p>Your registered email address is used to sign in to AppliedStack.</p>
                        </div>
                    </div>

                    <div className="settings-field">
                        <label htmlFor="security-email">
                            <span>Registered Email Address</span>
                            <span className="readonly-badge">Display Only</span>
                        </label>
                        <input
                            id="security-email"
                            type="email"
                            value={
                                emailLoading
                                    ? "Loading registered email..."
                                    : registeredEmail || "Unavailable"
                            }
                            readOnly
                            disabled
                            className="input-readonly"
                        />
                        <span className="field-helper">
                            Email changes are disabled because email verification is not configured.
                        </span>
                    </div>
                </section>

                {/* PASSWORD CHANGE CARD */}
                <section className="settings-card">
                    <div className="settings-card-header">
                        <div>
                            <h2>Change Password</h2>
                            <p>Verify your current password and choose a strong replacement.</p>
                        </div>
                    </div>

                    <form onSubmit={handleSubmit} noValidate>
                        <div className="settings-form-grid">
                            <div className="settings-field full-width">
                                <label htmlFor="current-password">Current Password *</label>
                                <div className="password-input-wrap">
                                    <input
                                        id="current-password"
                                        type={showPasswords.current ? "text" : "password"}
                                        placeholder="Enter your current password"
                                        value={currentPassword}
                                        onChange={(e) => {
                                            setCurrentPassword(e.target.value);
                                            clearFieldError("currentPassword");
                                        }}
                                        className={
                                            fieldErrors.currentPassword ? "input-error" : ""
                                        }
                                        autoComplete="current-password"
                                        required
                                    />
                                    <button
                                        type="button"
                                        className="password-toggle-btn"
                                        onClick={() => toggleVisibility("current")}
                                        aria-label={
                                            showPasswords.current
                                                ? "Hide current password"
                                                : "Show current password"
                                        }
                                    >
                                        <EyeIcon visible={showPasswords.current} />
                                    </button>
                                </div>
                                {fieldErrors.currentPassword && (
                                    <span className="field-error-text">
                                        {fieldErrors.currentPassword}
                                    </span>
                                )}
                            </div>

                            <div className="settings-field">
                                <label htmlFor="new-password">New Password *</label>
                                <div className="password-input-wrap">
                                    <input
                                        id="new-password"
                                        type={showPasswords.next ? "text" : "password"}
                                        placeholder="Create a strong new password"
                                        value={newPassword}
                                        onChange={(e) => {
                                            setNewPassword(e.target.value);
                                            clearFieldError("newPassword");
                                        }}
                                        className={fieldErrors.newPassword ? "input-error" : ""}
                                        autoComplete="new-password"
                                        required
                                    />
                                    <button
                                        type="button"
                                        className="password-toggle-btn"
                                        onClick={() => toggleVisibility("next")}
                                        aria-label={
                                            showPasswords.next
                                                ? "Hide new password"
                                                : "Show new password"
                                        }
                                    >
                                        <EyeIcon visible={showPasswords.next} />
                                    </button>
                                </div>
                                {fieldErrors.newPassword && (
                                    <span className="field-error-text">
                                        {fieldErrors.newPassword}
                                    </span>
                                )}
                            </div>

                            <div className="settings-field">
                                <label htmlFor="confirm-new-password">
                                    Confirm New Password *
                                </label>
                                <div className="password-input-wrap">
                                    <input
                                        id="confirm-new-password"
                                        type={showPasswords.confirm ? "text" : "password"}
                                        placeholder="Re-enter your new password"
                                        value={confirmPassword}
                                        onChange={(e) => {
                                            setConfirmPassword(e.target.value);
                                            clearFieldError("confirmPassword");
                                        }}
                                        className={
                                            fieldErrors.confirmPassword ? "input-error" : ""
                                        }
                                        autoComplete="new-password"
                                        required
                                    />
                                    <button
                                        type="button"
                                        className="password-toggle-btn"
                                        onClick={() => toggleVisibility("confirm")}
                                        aria-label={
                                            showPasswords.confirm
                                                ? "Hide confirm password"
                                                : "Show confirm password"
                                        }
                                    >
                                        <EyeIcon visible={showPasswords.confirm} />
                                    </button>
                                </div>
                                {fieldErrors.confirmPassword ? (
                                    <span className="field-error-text">
                                        {fieldErrors.confirmPassword}
                                    </span>
                                ) : (
                                    confirmPassword &&
                                    newPassword !== confirmPassword && (
                                        <span className="field-error-text">
                                            Passwords do not match yet.
                                        </span>
                                    )
                                )}
                            </div>

                            <div className="settings-field full-width">
                                <div className="password-strength-box">
                                    <div className="strength-bar-header">
                                        <span>Password Strength</span>
                                        <span
                                            className={`strength-label ${
                                                newPassword ? strength.level : ""
                                            }`}
                                        >
                                            {newPassword ? strength.label : "Not entered"}
                                        </span>
                                    </div>

                                    <div className="strength-segments" aria-hidden="true">
                                        {[1, 2, 3, 4].map((index) => (
                                            <span
                                                key={index}
                                                className={`strength-segment ${
                                                    newPassword && index <= strength.segments
                                                        ? `active-${strength.level}`
                                                        : ""
                                                }`}
                                            />
                                        ))}
                                    </div>

                                    <ul className="password-rules">
                                        <li className={strength.checks.minLength ? "met" : ""}>
                                            <span>{strength.checks.minLength ? "✓" : "○"}</span>
                                            <span>At least 8 characters</span>
                                        </li>
                                        <li className={strength.checks.uppercase ? "met" : ""}>
                                            <span>{strength.checks.uppercase ? "✓" : "○"}</span>
                                            <span>One uppercase letter (A-Z)</span>
                                        </li>
                                        <li className={strength.checks.lowercase ? "met" : ""}>
                                            <span>{strength.checks.lowercase ? "✓" : "○"}</span>
                                            <span>One lowercase letter (a-z)</span>
                                        </li>
                                        <li className={strength.checks.number ? "met" : ""}>
                                            <span>{strength.checks.number ? "✓" : "○"}</span>
                                            <span>One number (0-9)</span>
                                        </li>
                                        <li className={strength.checks.special ? "met" : ""}>
                                            <span>{strength.checks.special ? "✓" : "○"}</span>
                                            <span>One special character (!@#$...)</span>
                                        </li>
                                    </ul>
                                </div>
                            </div>
                        </div>

                        <div className="settings-actions">
                            <button
                                type="submit"
                                className="btn-primary"
                                disabled={saving}
                            >
                                {saving ? "Updating Password..." : "Update Password"}
                            </button>
                        </div>
                    </form>
                </section>
            </div>
        </div>
    );
}

export default SecuritySettings;
