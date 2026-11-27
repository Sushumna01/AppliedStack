import { useEffect, useState } from "react";
import api from "../../services/api";
import "./Settings.css";

const DEFAULT_PREFERENCES = {
    enabled: true,
    interviewReminders: true,
    deadlineReminders: true,
    expectedResponseReminders: true,
    upcomingApplicationReminders: true,
    reminderTiming: "1_day_before"
};

const TIMING_OPTIONS = [
    { value: "same_day", label: "On the same day" },
    { value: "1_day_before", label: "1 day before" },
    { value: "2_days_before", label: "2 days before" },
    { value: "3_days_before", label: "3 days before" }
];

const REMINDER_ITEMS = [
    {
        key: "interviewReminders",
        title: "Interview reminders",
        description: "Stay prepared ahead of scheduled technical and HR interviews."
    },
    {
        key: "deadlineReminders",
        title: "Application deadline reminders",
        description: "Remember closing dates before internship and job portals lock."
    },
    {
        key: "expectedResponseReminders",
        title: "Expected response date reminders",
        description: "Know when to follow up if you have not heard back from a recruiter."
    },
    {
        key: "upcomingApplicationReminders",
        title: "Upcoming application reminders",
        description: "Keep upcoming application milestones and tasks on your radar."
    }
];

function ToggleSwitch({ id, checked, disabled, onToggle, label }) {
    return (
        <button
            id={id}
            type="button"
            role="switch"
            aria-checked={checked}
            aria-label={label}
            className={`toggle-switch ${checked ? "checked" : ""}`}
            onClick={onToggle}
            disabled={disabled}
        >
            <span className="toggle-thumb" />
        </button>
    );
}

function NotificationsSettings() {
    const [preferences, setPreferences] = useState(DEFAULT_PREFERENCES);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [fetchError, setFetchError] = useState("");
    const [statusMessage, setStatusMessage] = useState({ type: "", text: "" });

    const loadPreferences = async () => {
        try {
            const response = await api.get("/settings/notifications");
            setPreferences({
                ...DEFAULT_PREFERENCES,
                ...(response.data.preferences || {})
            });
            setFetchError("");
        } catch (err) {
            setFetchError(
                err.response?.data?.message ||
                    "Unable to load notification preferences. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        let active = true;

        async function fetchInitialPreferences() {
            try {
                const response = await api.get("/settings/notifications");
                if (!active) return;
                setPreferences({
                    ...DEFAULT_PREFERENCES,
                    ...(response.data.preferences || {})
                });
                setFetchError("");
            } catch (err) {
                if (!active) return;
                setFetchError(
                    err.response?.data?.message ||
                        "Unable to load notification preferences. Please try again."
                );
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        }

        fetchInitialPreferences();

        return () => {
            active = false;
        };
    }, []);

    const handleToggle = (key) => {
        setPreferences((prev) => ({
            ...prev,
            [key]: !prev[key]
        }));
        if (statusMessage.text) {
            setStatusMessage({ type: "", text: "" });
        }
    };

    const handleTimingChange = (event) => {
        const value = event.target.value;
        setPreferences((prev) => ({
            ...prev,
            reminderTiming: value
        }));
        if (statusMessage.text) {
            setStatusMessage({ type: "", text: "" });
        }
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setStatusMessage({ type: "", text: "" });

        try {
            setSaving(true);
            const response = await api.put("/settings/notifications", preferences);
            setPreferences({
                ...DEFAULT_PREFERENCES,
                ...(response.data.preferences || {})
            });
            setStatusMessage({
                type: "success",
                text:
                    response.data.message ||
                    "Notification preferences saved successfully."
            });
        } catch (err) {
            setStatusMessage({
                type: "error",
                text:
                    err.response?.data?.message ||
                    "Unable to save notification preferences. Please try again."
            });
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="settings-page">
                <header className="settings-header">
                    <div>
                        <span className="settings-breadcrumb">Settings / Notifications</span>
                        <h1>Notifications</h1>
                        <p>Control which application reminders you prefer to receive.</p>
                    </div>
                </header>
                <div className="settings-loading-card">
                    Loading notification preferences...
                </div>
            </div>
        );
    }

    if (fetchError) {
        return (
            <div className="settings-page">
                <header className="settings-header">
                    <div>
                        <span className="settings-breadcrumb">Settings / Notifications</span>
                        <h1>Notifications</h1>
                        <p>Control which application reminders you prefer to receive.</p>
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
                            loadPreferences();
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
                    <span className="settings-breadcrumb">Settings / Notifications</span>
                    <h1>Notifications</h1>
                    <p>Configure your reminder preferences and preferred lead time.</p>
                </div>
            </header>

            <form className="settings-stack" onSubmit={handleSubmit}>
                {statusMessage.text && (
                    <div
                        className={`settings-alert ${statusMessage.type}`}
                        role={statusMessage.type === "error" ? "alert" : "status"}
                    >
                        <span>{statusMessage.text}</span>
                    </div>
                )}

                <div className="settings-alert info">
                    <span>
                        Your reminder preferences are saved to your account profile. External
                        email, browser, and push delivery channels are not yet enabled.
                    </span>
                </div>

                {/* NOTIFICATION PREFERENCES CARD */}
                <section className="settings-card">
                    <div className="settings-card-header">
                        <div>
                            <h2>Notification Preferences</h2>
                            <p>Enable or disable reminders for specific application events.</p>
                        </div>
                    </div>

                    <div className="notification-list">
                        <div className="notification-row master-row">
                            <div className="notification-row-text">
                                <h3>Enable all notifications</h3>
                                <p>
                                    Master switch to turn all application reminder preferences on or
                                    off.
                                </p>
                            </div>
                            <ToggleSwitch
                                id="toggle-all-notifications"
                                checked={preferences.enabled}
                                disabled={saving}
                                onToggle={() => handleToggle("enabled")}
                                label="Enable all notifications"
                            />
                        </div>

                        {REMINDER_ITEMS.map((item) => (
                            <div
                                key={item.key}
                                className={`notification-row ${
                                    !preferences.enabled ? "dimmed" : ""
                                }`}
                            >
                                <div className="notification-row-text">
                                    <h3>{item.title}</h3>
                                    <p>{item.description}</p>
                                </div>
                                <ToggleSwitch
                                    id={`toggle-${item.key}`}
                                    checked={Boolean(preferences[item.key])}
                                    disabled={saving || !preferences.enabled}
                                    onToggle={() => handleToggle(item.key)}
                                    label={item.title}
                                />
                            </div>
                        ))}
                    </div>
                </section>

                {/* REMINDER TIMING CARD */}
                <section className="settings-card">
                    <div className="settings-card-header">
                        <div>
                            <h2>Reminder Timing</h2>
                            <p>Choose how early you want reminders scheduled before each date.</p>
                        </div>
                    </div>

                    <div className="timing-row">
                        <div className="notification-row-text">
                            <h3>Lead time before event</h3>
                            <p>
                                Applies to interview, deadline, expected response, and upcoming
                                reminders.
                            </p>
                        </div>

                        <div className="settings-field">
                            <label htmlFor="reminder-timing-select">Select reminder timing</label>
                            <select
                                id="reminder-timing-select"
                                value={preferences.reminderTiming}
                                onChange={handleTimingChange}
                                disabled={saving || !preferences.enabled}
                            >
                                {TIMING_OPTIONS.map((option) => (
                                    <option key={option.value} value={option.value}>
                                        {option.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div className="settings-actions">
                        <button type="submit" className="btn-primary" disabled={saving}>
                            {saving ? "Saving Preferences..." : "Save Preferences"}
                        </button>
                    </div>
                </section>
            </form>
        </div>
    );
}

export default NotificationsSettings;
