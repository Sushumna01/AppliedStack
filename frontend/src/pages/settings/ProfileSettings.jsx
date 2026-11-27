import { useEffect, useRef, useState } from "react";
import api from "../../services/api";
import "./Settings.css";

const EMPTY_PROFILE = {
    name: "",
    email: "",
    avatar: "",
    phone: "",
    college: "",
    degree: "",
    branch: "",
    graduationYear: ""
};

function getInitials(name) {
    const parts = String(name || "")
        .trim()
        .split(/\s+/)
        .filter(Boolean);
    if (parts.length === 0) return "AS";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function resizeImageToDataUrl(file, maxSize = 256) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
            const img = new Image();
            img.onload = () => {
                const canvas = document.createElement("canvas");
                const scale = Math.min(maxSize / img.width, maxSize / img.height, 1);
                const width = Math.max(1, Math.round(img.width * scale));
                const height = Math.max(1, Math.round(img.height * scale));
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext("2d");
                ctx.drawImage(img, 0, 0, width, height);
                resolve(canvas.toDataURL("image/jpeg", 0.85));
            };
            img.onerror = () => reject(new Error("Could not process selected image."));
            img.src = reader.result;
        };
        reader.onerror = () => reject(new Error("Could not read selected file."));
        reader.readAsDataURL(file);
    });
}

function normalizeProfile(profile = {}) {
    return {
        name: profile.name || "",
        email: profile.email || "",
        avatar: profile.avatar || "",
        phone: profile.phone || "",
        college: profile.college || "",
        degree: profile.degree || "",
        branch: profile.branch || "",
        graduationYear:
            profile.graduationYear !== null && profile.graduationYear !== undefined
                ? String(profile.graduationYear)
                : ""
    };
}

function ProfileSettings() {
    const [formData, setFormData] = useState(EMPTY_PROFILE);
    const [savedProfile, setSavedProfile] = useState(EMPTY_PROFILE);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [fetchError, setFetchError] = useState("");
    const [fieldErrors, setFieldErrors] = useState({});
    const [statusMessage, setStatusMessage] = useState({ type: "", text: "" });

    const fileInputRef = useRef(null);

    const loadProfile = async () => {
        try {
            const response = await api.get("/settings/profile");
            const normalized = normalizeProfile(response.data.profile);
            setFormData(normalized);
            setSavedProfile(normalized);
            setFetchError("");
        } catch (err) {
            setFetchError(
                err.response?.data?.message ||
                    "Unable to load your profile information. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        let active = true;

        async function fetchInitialProfile() {
            try {
                const response = await api.get("/settings/profile");
                if (!active) return;
                const normalized = normalizeProfile(response.data.profile);
                setFormData(normalized);
                setSavedProfile(normalized);
                setFetchError("");
            } catch (err) {
                if (!active) return;
                setFetchError(
                    err.response?.data?.message ||
                        "Unable to load your profile information. Please try again."
                );
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        }

        fetchInitialProfile();

        return () => {
            active = false;
        };
    }, []);

    const handleChange = (event) => {
        const { name, value } = event.target;
        setFormData((prev) => ({
            ...prev,
            [name]: value
        }));
        if (fieldErrors[name]) {
            setFieldErrors((prev) => ({ ...prev, [name]: "" }));
        }
        if (statusMessage.text) {
            setStatusMessage({ type: "", text: "" });
        }
    };

    const handleAvatarFileChange = async (event) => {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (!file) return;

        if (!/^image\/(png|jpeg|jpg|webp|gif)$/i.test(file.type)) {
            setFieldErrors((prev) => ({
                ...prev,
                avatar: "Please select a PNG, JPEG, WebP, or GIF image."
            }));
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            setFieldErrors((prev) => ({
                ...prev,
                avatar: "Image size must be 5 MB or smaller."
            }));
            return;
        }

        try {
            const compressedDataUrl = await resizeImageToDataUrl(file);
            setFormData((prev) => ({ ...prev, avatar: compressedDataUrl }));
            setFieldErrors((prev) => ({ ...prev, avatar: "" }));
            setStatusMessage({ type: "", text: "" });
        } catch (err) {
            setFieldErrors((prev) => ({
                ...prev,
                avatar: err.message || "Failed to load selected image."
            }));
        }
    };

    const handleRemoveAvatar = () => {
        setFormData((prev) => ({ ...prev, avatar: "" }));
        setFieldErrors((prev) => ({ ...prev, avatar: "" }));
        setStatusMessage({ type: "", text: "" });
    };

    const validateForm = () => {
        const errors = {};
        const trimmedName = formData.name.trim();
        const trimmedPhone = formData.phone.trim();
        const trimmedYear = formData.graduationYear.trim();
        const trimmedAvatar = formData.avatar.trim();

        if (trimmedName.length < 2 || trimmedName.length > 80) {
            errors.name = "Full name must be between 2 and 80 characters.";
        }

        if (trimmedPhone) {
            const digits = trimmedPhone.replace(/\D/g, "");
            if (!/^[+\d\s()-]{7,20}$/.test(trimmedPhone) || digits.length < 7) {
                errors.phone = "Enter a valid phone number (at least 7 digits).";
            }
        }

        if (formData.college.trim().length > 120) {
            errors.college = "College/University name cannot exceed 120 characters.";
        }

        if (formData.degree.trim().length > 80) {
            errors.degree = "Degree cannot exceed 80 characters.";
        }

        if (formData.branch.trim().length > 100) {
            errors.branch = "Branch/Specialization cannot exceed 100 characters.";
        }

        if (trimmedYear) {
            const numericYear = Number(trimmedYear);
            if (!Number.isInteger(numericYear) || numericYear < 1980 || numericYear > 2040) {
                errors.graduationYear = "Graduation year must be between 1980 and 2040.";
            }
        }

        if (trimmedAvatar && !trimmedAvatar.startsWith("data:image/")) {
            try {
                const parsed = new URL(trimmedAvatar);
                if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
                    errors.avatar = "Avatar URL must begin with http:// or https://.";
                }
            } catch {
                errors.avatar = "Enter a valid image URL or upload a photo.";
            }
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
                text: "Please correct the highlighted fields before saving."
            });
            return;
        }

        try {
            setSaving(true);
            const payload = {
                name: formData.name.trim(),
                avatar: formData.avatar.trim(),
                phone: formData.phone.trim(),
                college: formData.college.trim(),
                degree: formData.degree.trim(),
                branch: formData.branch.trim(),
                graduationYear: formData.graduationYear.trim()
                    ? Number(formData.graduationYear.trim())
                    : null
            };

            const response = await api.put("/settings/profile", payload);
            const normalized = normalizeProfile(response.data.profile);
            setFormData(normalized);
            setSavedProfile(normalized);
            setStatusMessage({
                type: "success",
                text: response.data.message || "Profile updated successfully."
            });
        } catch (err) {
            setStatusMessage({
                type: "error",
                text:
                    err.response?.data?.message ||
                    "Unable to save profile changes. Please try again."
            });
        } finally {
            setSaving(false);
        }
    };

    const handleReset = () => {
        setFormData(savedProfile);
        setFieldErrors({});
        setStatusMessage({ type: "", text: "" });
    };

    if (loading) {
        return (
            <div className="settings-page">
                <header className="settings-header">
                    <div>
                        <span className="settings-breadcrumb">Settings / Profile</span>
                        <h1>Profile Settings</h1>
                        <p>Manage your personal details and academic information.</p>
                    </div>
                </header>
                <div className="settings-loading-card">Loading your profile...</div>
            </div>
        );
    }

    if (fetchError) {
        return (
            <div className="settings-page">
                <header className="settings-header">
                    <div>
                        <span className="settings-breadcrumb">Settings / Profile</span>
                        <h1>Profile Settings</h1>
                        <p>Manage your personal details and academic information.</p>
                    </div>
                </header>
                <div className="settings-alert error" role="alert">
                    <span>{fetchError}</span>
                    <button
                        type="button"
                        className="settings-retry-btn"
                        onClick={() => {
                            setLoading(true);
                            setFetchError("");
                            loadProfile();
                        }}
                    >
                        Retry
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="settings-page">
            <header className="settings-header">
                <div>
                    <span className="settings-breadcrumb">Settings / Profile</span>
                    <h1>Profile Settings</h1>
                    <p>Keep your student profile and academic background up to date.</p>
                </div>
            </header>

            <form className="settings-stack" onSubmit={handleSubmit} noValidate>
                {statusMessage.text && (
                    <div
                        className={`settings-alert ${statusMessage.type}`}
                        role={statusMessage.type === "error" ? "alert" : "status"}
                    >
                        <span>{statusMessage.text}</span>
                    </div>
                )}

                {/* AVATAR CARD */}
                <section className="settings-card">
                    <div className="settings-card-header">
                        <div>
                            <h2>Profile Photo</h2>
                            <p>Upload a photo or paste an image URL for your account avatar.</p>
                        </div>
                    </div>

                    <div className="profile-avatar-row">
                        <div className="profile-avatar-circle" aria-label="Profile avatar">
                            {formData.avatar ? (
                                <img src={formData.avatar} alt={formData.name || "User avatar"} />
                            ) : (
                                <span>{getInitials(formData.name)}</span>
                            )}
                        </div>

                        <div className="profile-avatar-meta">
                            <h3>{formData.name || "Student Profile"}</h3>
                            <p>PNG, JPG, WebP, or GIF up to 5 MB. Automatically resized for fast loading.</p>

                            <div className="profile-avatar-actions">
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept="image/png,image/jpeg,image/webp,image/gif"
                                    className="hidden-file-input"
                                    onChange={handleAvatarFileChange}
                                />
                                <button
                                    type="button"
                                    className="btn-secondary"
                                    onClick={() => fileInputRef.current?.click()}
                                    disabled={saving}
                                >
                                    Upload Photo
                                </button>
                                {formData.avatar && (
                                    <button
                                        type="button"
                                        className="btn-danger-ghost"
                                        onClick={handleRemoveAvatar}
                                        disabled={saving}
                                    >
                                        Remove Photo
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="avatar-url-row">
                        <div className="settings-field">
                            <label htmlFor="profile-avatar-url">Or paste an Avatar Image URL</label>
                            <input
                                id="profile-avatar-url"
                                type="url"
                                name="avatar"
                                placeholder="https://example.com/avatar.jpg"
                                value={
                                    formData.avatar.startsWith("data:image/")
                                        ? ""
                                        : formData.avatar
                                }
                                onChange={handleChange}
                                className={fieldErrors.avatar ? "input-error" : ""}
                            />
                            {fieldErrors.avatar && (
                                <span className="field-error-text">{fieldErrors.avatar}</span>
                            )}
                        </div>
                    </div>
                </section>

                {/* PERSONAL & ACADEMIC DETAILS CARD */}
                <section className="settings-card">
                    <div className="settings-card-header">
                        <div>
                            <h2>Personal & Academic Details</h2>
                            <p>Your profile details are private to your AppliedStack account.</p>
                        </div>
                    </div>

                    <div className="settings-form-grid">
                        <div className="settings-field">
                            <label htmlFor="profile-name">Full Name *</label>
                            <input
                                id="profile-name"
                                type="text"
                                name="name"
                                placeholder="Enter your full name"
                                value={formData.name}
                                onChange={handleChange}
                                className={fieldErrors.name ? "input-error" : ""}
                                required
                            />
                            {fieldErrors.name && (
                                <span className="field-error-text">{fieldErrors.name}</span>
                            )}
                        </div>

                        <div className="settings-field">
                            <label htmlFor="profile-email">
                                <span>Email Address</span>
                                <span className="readonly-badge">Registered</span>
                            </label>
                            <input
                                id="profile-email"
                                type="email"
                                name="email"
                                value={formData.email}
                                readOnly
                                disabled
                                className="input-readonly"
                            />
                            <span className="field-helper">
                                Primary login email cannot be changed without verification.
                            </span>
                        </div>

                        <div className="settings-field">
                            <label htmlFor="profile-phone">Phone Number</label>
                            <input
                                id="profile-phone"
                                type="tel"
                                name="phone"
                                placeholder="e.g. +91 98765 43210"
                                value={formData.phone}
                                onChange={handleChange}
                                className={fieldErrors.phone ? "input-error" : ""}
                            />
                            {fieldErrors.phone && (
                                <span className="field-error-text">{fieldErrors.phone}</span>
                            )}
                        </div>

                        <div className="settings-field">
                            <label htmlFor="profile-college">College / University Name</label>
                            <input
                                id="profile-college"
                                type="text"
                                name="college"
                                placeholder="e.g. National Institute of Technology"
                                value={formData.college}
                                onChange={handleChange}
                                className={fieldErrors.college ? "input-error" : ""}
                            />
                            {fieldErrors.college && (
                                <span className="field-error-text">{fieldErrors.college}</span>
                            )}
                        </div>

                        <div className="settings-field">
                            <label htmlFor="profile-degree">Degree</label>
                            <input
                                id="profile-degree"
                                type="text"
                                name="degree"
                                list="degree-suggestions"
                                placeholder="e.g. B.Tech, B.E., B.Sc, MCA"
                                value={formData.degree}
                                onChange={handleChange}
                                className={fieldErrors.degree ? "input-error" : ""}
                            />
                            <datalist id="degree-suggestions">
                                <option value="B.Tech" />
                                <option value="B.E." />
                                <option value="B.Sc" />
                                <option value="BCA" />
                                <option value="M.Tech" />
                                <option value="MCA" />
                                <option value="M.Sc" />
                                <option value="MBA" />
                            </datalist>
                            {fieldErrors.degree && (
                                <span className="field-error-text">{fieldErrors.degree}</span>
                            )}
                        </div>

                        <div className="settings-field">
                            <label htmlFor="profile-branch">Branch / Specialization</label>
                            <input
                                id="profile-branch"
                                type="text"
                                name="branch"
                                placeholder="e.g. Computer Science & Engineering"
                                value={formData.branch}
                                onChange={handleChange}
                                className={fieldErrors.branch ? "input-error" : ""}
                            />
                            {fieldErrors.branch && (
                                <span className="field-error-text">{fieldErrors.branch}</span>
                            )}
                        </div>

                        <div className="settings-field">
                            <label htmlFor="profile-graduation-year">Graduation Year</label>
                            <input
                                id="profile-graduation-year"
                                type="number"
                                name="graduationYear"
                                min={1980}
                                max={2040}
                                placeholder="e.g. 2027"
                                value={formData.graduationYear}
                                onChange={handleChange}
                                className={fieldErrors.graduationYear ? "input-error" : ""}
                            />
                            {fieldErrors.graduationYear && (
                                <span className="field-error-text">
                                    {fieldErrors.graduationYear}
                                </span>
                            )}
                        </div>
                    </div>

                    <div className="settings-actions">
                        <button
                            type="button"
                            className="btn-secondary"
                            onClick={handleReset}
                            disabled={saving}
                        >
                            Cancel / Reset
                        </button>
                        <button type="submit" className="btn-primary" disabled={saving}>
                            {saving ? "Saving Changes..." : "Save Changes"}
                        </button>
                    </div>
                </section>
            </form>
        </div>
    );
}

export default ProfileSettings;
