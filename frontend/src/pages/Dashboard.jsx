import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import ResumeSelectorField from "../components/ResumeSelectorField";
import { getCompanyAvatarColor, getCompanyInitials } from "../utils/resumeUtils";
import {
    computeApplicationStats,
    formatLocalDate,
    parseLocalDate
} from "../utils/applicationStats";
import "./Dashboard.css";

const getTodayDate = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
};

const getEmptyApplication = () => ({
    companyName: "",
    role: "",
    applicationDate: getTodayDate(),
    status: "Applied",
    deadline: "",
    interviewDate: "",
    expectedResponseDate: "",
    jobLink: "",
    resumeId: "",
    notes: ""
});

function formatEventChip(dateValue) {
    const date = parseLocalDate(dateValue);
    if (!date) {
        return { month: "—", day: "—", full: "—" };
    }
    return {
        month: date.toLocaleDateString("en-US", { month: "short" }),
        day: String(date.getDate()),
        full: formatLocalDate(dateValue)
    };
}

function Dashboard() {
    // APPLICATION DATA
    const [applications, setApplications] = useState([]);
    const [resumes, setResumes] = useState([]);
    const [loadingResumes, setLoadingResumes] = useState(false);
    const [userName, setUserName] = useState("");

    // ADD APPLICATION FORM
    const [showAddForm, setShowAddForm] = useState(false);
    const [saving, setSaving] = useState(false);
    const [formError, setFormError] = useState("");
    const [newApplication, setNewApplication] = useState(
        getEmptyApplication
    );

    // FETCH APPLICATIONS AND PROFILE GREETING
    useEffect(() => {
        let active = true;

        async function loadInitialDashboard() {
            try {
                const [appsRes, profileRes] = await Promise.allSettled([
                    api.get("/applications"),
                    api.get("/settings/profile")
                ]);

                if (!active) return;

                if (appsRes.status === "fulfilled") {
                    const data = appsRes.value.data;
                    setApplications(
                        Array.isArray(data)
                            ? data
                            : data.applications || []
                    );
                }

                if (profileRes.status === "fulfilled") {
                    const fullName = profileRes.value.data?.profile?.name || "";
                    setUserName(fullName.split(/\s+/)[0] || "");
                }
            } catch (err) {
                console.error("Error loading dashboard:", err);
            }
        }

        loadInitialDashboard();

        return () => {
            active = false;
        };
    }, []);

    async function fetchApplications() {
        try {
            const response = await api.get("/applications");
            const data = response.data;
            setApplications(
                Array.isArray(data)
                    ? data
                    : data.applications || []
            );
        } catch (err) {
            console.error("Error fetching applications:", err);
        }
    }

    async function fetchResumes() {
        try {
            setLoadingResumes(true);
            const response = await api.get("/resumes");
            setResumes(response.data.resumes || []);
        } catch (err) {
            console.error("Error fetching resumes:", err);
        } finally {
            setLoadingResumes(false);
        }
    }

    function openAddForm() {
        setShowAddForm(true);
        fetchResumes();
    }

    // FORM HANDLING
    function handleFormChange(event) {
        const { name, value } = event.target;

        setNewApplication((previous) => ({
            ...previous,
            [name]: value
        }));
    }

    function closeAddForm() {
        if (saving) return;

        setShowAddForm(false);
        setFormError("");
        setNewApplication(getEmptyApplication());
    }

    async function handleAddApplication(event) {
        event.preventDefault();

        try {
            setSaving(true);
            setFormError("");

            const applicationData = {
                ...newApplication,
                deadline: newApplication.deadline || null,
                interviewDate: newApplication.interviewDate || null,
                expectedResponseDate:
                    newApplication.expectedResponseDate || null,
                jobLink: newApplication.jobLink.trim() || undefined,
                resumeId: newApplication.resumeId || null,
                notes: newApplication.notes.trim()
            };

            // CREATE APPLICATION
            await api.post("/applications", applicationData);

            // REFRESH DASHBOARD DATA
            await fetchApplications();

            // CLOSE FORM
            setShowAddForm(false);
            setNewApplication(getEmptyApplication());
            setFormError("");

        } catch (err) {
            console.error("Error adding application:", err);

            setFormError(
                err.response?.data?.message ||
                "Unable to save application. Please try again."
            );
        } finally {
            setSaving(false);
        }
    }

    // DASHBOARD STATISTICS (SINGLE SOURCE OF TRUTH)
    const stats = useMemo(
        () => computeApplicationStats(applications),
        [applications]
    );

    const {
        totalApplications,
        statusCounts,
        currentMonthCount,
        completedCount,
        completionRate,
        upcomingApplicationsCount,
        upcomingEvents,
        recentApplications
    } = stats;

    // STATUS CARDS
    const statusCards = [
        {
            title: "Applied",
            tag: "Submitted",
            count: statusCounts.Applied,
            icon: "✉",
            color: "indigo"
        },
        {
            title: "Assessment",
            tag: "Online Test",
            count: statusCounts.Assessment,
            icon: "▤",
            color: "teal"
        },
        {
            title: "Interview",
            tag: "Active Stage",
            count: statusCounts.Interview,
            icon: "♙",
            color: "pink"
        },
        {
            title: "Offers",
            tag: "Offer",
            count: statusCounts.Offer,
            icon: "★",
            color: "green"
        }
    ];

    return (
        <div className="dashboard-page">
            {/* HERO HEADER */}
            <header className="dashboard-hero">
                <div>
                    <span className="dashboard-hero-badge">
                        <span className="dashboard-hero-dot" />
                        Career Pipeline Overview
                    </span>
                    <h1>Welcome back{userName ? `, ${userName}` : ""}!</h1>
                    <p>
                        Track your internship and job applications, upcoming interviews, and
                        overall progress in one workspace.
                    </p>
                </div>

                <div className="dashboard-hero-actions">
                    <Link to="/applications" className="dash-btn-secondary">
                        View All Applications
                    </Link>
                    <button
                        type="button"
                        className="dash-btn-primary"
                        onClick={openAddForm}
                    >
                        + Add Application
                    </button>
                </div>
            </header>

            <div className="dashboard-grid-layout">
                {/* MAIN LEFT COLUMN */}
                <div className="dashboard-content">
                    {/* APPLICATION STATUS CARDS */}
                    <section className="dashboard-section">
                        <div className="section-header-inline">
                            <h2 className="section-title">Application Status</h2>
                        </div>

                        <div className="status-grid">
                            {statusCards.map((card) => (
                                <div
                                    className={`status-card ${card.color}`}
                                    key={card.title}
                                >
                                    <div className="status-card-top">
                                        <div className="status-icon">
                                            {card.icon}
                                        </div>
                                        <span className="status-pill-tag">
                                            {card.tag}
                                        </span>
                                    </div>

                                    <div>
                                        <h3>{card.title}</h3>
                                        <p>{card.count}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>

                    {/* APPLICATION OVERVIEW CARDS */}
                    <section className="dashboard-section">
                        <div className="section-header-inline">
                            <h2 className="section-title">Application Overview</h2>
                        </div>

                        <div className="overview-grid">
                            <div className="overview-card">
                                <span className="overview-icon-box blue">▰</span>
                                <h3>Total Applications</h3>
                                <p>{totalApplications}</p>
                            </div>

                            <div className="overview-card">
                                <span className="overview-icon-box orange">▦</span>
                                <h3>This Month</h3>
                                <p>{currentMonthCount}</p>
                            </div>

                            <div className="overview-card">
                                <span className="overview-icon-box purple">◷</span>
                                <h3>Upcoming</h3>
                                <p>{upcomingApplicationsCount}</p>
                            </div>

                            <div className="overview-card">
                                <span className="overview-icon-box teal">✓</span>
                                <h3>Completed</h3>
                                <p>{completedCount}</p>
                            </div>

                            <button
                                type="button"
                                className="overview-add-card"
                                onClick={openAddForm}
                                aria-label="Add new application"
                            >
                                <span>+</span>
                                <small>New Role</small>
                            </button>
                        </div>
                    </section>

                    {/* RECENT APPLICATIONS */}
                    <section className="dashboard-section">
                        <div className="section-header-inline">
                            <h2 className="section-title">Recent Applications</h2>
                            <Link to="/applications" className="section-link">
                                Manage all →
                            </Link>
                        </div>

                        <div className="recent-apps-card">
                            {recentApplications.length === 0 ? (
                                <div className="recent-empty-box">
                                    No applications yet. Click{" "}
                                    <strong>+ Add Application</strong> to log your first
                                    opportunity.
                                </div>
                            ) : (
                                <div className="recent-apps-list">
                                    {recentApplications.map((app) => (
                                        <div className="recent-app-row" key={app._id}>
                                            <div className="recent-company-wrap">
                                                <div
                                                    className="recent-company-avatar"
                                                    style={{
                                                        background: getCompanyAvatarColor(
                                                            app.companyName
                                                        )
                                                    }}
                                                >
                                                    {getCompanyInitials(app.companyName)}
                                                </div>
                                                <div className="recent-company-text">
                                                    <strong>{app.companyName}</strong>
                                                    <span>{app.role}</span>
                                                </div>
                                            </div>

                                            <span className="recent-meta-col">
                                                {formatEventChip(app.applicationDate).full}
                                            </span>

                                            <span
                                                className={`recent-resume-chip ${
                                                    app.resume ? "" : "empty"
                                                }`}
                                            >
                                                {app.resume
                                                    ? app.resume.name
                                                    : "No resume"}
                                            </span>

                                            <span
                                                className={`dash-status-badge ${String(
                                                    app.status || "applied"
                                                ).toLowerCase()}`}
                                            >
                                                {app.status}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </section>
                </div>

                {/* RIGHT SUMMARY PANEL */}
                <aside className="dashboard-right-panel">
                    {/* APPLICATION PROGRESS */}
                    <div className="dash-side-card">
                        <div className="dash-side-card-head">
                            <h3>Application Progress</h3>
                            <span className="progress-percent-pill">
                                {completionRate}%
                            </span>
                        </div>

                        <div className="progress-info">
                            {completedCount} of {totalApplications} applications reached a
                            final outcome
                        </div>

                        <div className="progress-track">
                            <div
                                className="progress-fill"
                                style={{ width: `${completionRate}%` }}
                            />
                        </div>

                        <p className="progress-caption">
                            {totalApplications
                                ? `${totalApplications - completedCount} active applications still in progress`
                                : "Your progress bar updates as applications move forward"}
                        </p>
                    </div>

                    {/* UPCOMING ACTIVITIES */}
                    <div className="dash-side-card">
                        <div className="dash-side-card-head">
                            <h3>Upcoming Activities</h3>
                            <Link to="/upcoming" className="section-link">
                                View all →
                            </Link>
                        </div>

                        {upcomingEvents.length === 0 ? (
                            <div className="empty-upcoming-box">
                                No upcoming interviews, deadlines, or expected responses
                                scheduled yet.
                            </div>
                        ) : (
                            <div className="upcoming-events-stack">
                                {upcomingEvents.slice(0, 5).map((event, idx) => {
                                    const chip = formatEventChip(event.eventDate);
                                    return (
                                        <div
                                            className="upcoming-event-item"
                                            key={`${event._id}-${event.eventType}-${idx}`}
                                        >
                                            <div
                                                className={`event-date-chip ${event.eventType}`}
                                            >
                                                <span>{chip.month}</span>
                                                <strong>{chip.day}</strong>
                                            </div>

                                            <div className="event-info">
                                                <strong>{event.companyName}</strong>
                                                <p>{event.role}</p>
                                                <span
                                                    className={`event-type-tag ${event.eventType}`}
                                                >
                                                    {event.eventLabel}
                                                </span>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </aside>
            </div>

            {/* ADD APPLICATION MODAL */}
            {showAddForm && (
                <div
                    className="modal-overlay"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            closeAddForm();
                        }
                    }}
                >
                    <div
                        className="application-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="add-application-title"
                    >
                        <div className="modal-header">
                            <div>
                                <h2 id="add-application-title">
                                    Add New Application
                                </h2>
                                <p>
                                    Enter the details of your internship or job opportunity.
                                </p>
                            </div>

                            <button
                                type="button"
                                className="modal-close"
                                onClick={closeAddForm}
                                disabled={saving}
                                aria-label="Close form"
                            >
                                ×
                            </button>
                        </div>

                        <form onSubmit={handleAddApplication}>
                            <div className="form-grid">
                                <div className="form-field">
                                    <label htmlFor="companyName">
                                        Company Name *
                                    </label>
                                    <input
                                        id="companyName"
                                        type="text"
                                        name="companyName"
                                        placeholder="e.g. Google"
                                        value={newApplication.companyName}
                                        onChange={handleFormChange}
                                        minLength={2}
                                        maxLength={100}
                                        required
                                    />
                                </div>

                                <div className="form-field">
                                    <label htmlFor="role">
                                        Job Role *
                                    </label>
                                    <input
                                        id="role"
                                        type="text"
                                        name="role"
                                        placeholder="e.g. Software Engineering Intern"
                                        value={newApplication.role}
                                        onChange={handleFormChange}
                                        minLength={2}
                                        maxLength={100}
                                        required
                                    />
                                </div>

                                <div className="form-field">
                                    <label htmlFor="applicationDate">
                                        Application Date *
                                    </label>
                                    <input
                                        id="applicationDate"
                                        type="date"
                                        name="applicationDate"
                                        value={newApplication.applicationDate}
                                        onChange={handleFormChange}
                                        required
                                    />
                                </div>

                                <div className="form-field">
                                    <label htmlFor="status">
                                        Application Status *
                                    </label>
                                    <select
                                        id="status"
                                        name="status"
                                        value={newApplication.status}
                                        onChange={handleFormChange}
                                        required
                                    >
                                        <option value="Applied">Applied</option>
                                        <option value="Assessment">Assessment</option>
                                        <option value="Shortlisted">Shortlisted</option>
                                        <option value="Interview">Interview</option>
                                        <option value="Selected">Selected</option>
                                        <option value="Offer">Offer</option>
                                        <option value="Rejected">Rejected</option>
                                        <option value="Withdrawn">Withdrawn</option>
                                    </select>
                                </div>

                                <div className="form-field">
                                    <label htmlFor="deadline">
                                        Application Deadline
                                    </label>
                                    <input
                                        id="deadline"
                                        type="date"
                                        name="deadline"
                                        value={newApplication.deadline}
                                        onChange={handleFormChange}
                                    />
                                </div>

                                <div className="form-field">
                                    <label htmlFor="interviewDate">
                                        Interview Date
                                    </label>
                                    <input
                                        id="interviewDate"
                                        type="date"
                                        name="interviewDate"
                                        value={newApplication.interviewDate}
                                        onChange={handleFormChange}
                                    />
                                </div>

                                <div className="form-field">
                                    <label htmlFor="expectedResponseDate">
                                        Expected Response Date
                                    </label>
                                    <input
                                        id="expectedResponseDate"
                                        type="date"
                                        name="expectedResponseDate"
                                        value={newApplication.expectedResponseDate}
                                        onChange={handleFormChange}
                                    />
                                </div>

                                <div className="form-field">
                                    <label htmlFor="jobLink">
                                        Job Link
                                    </label>
                                    <input
                                        id="jobLink"
                                        type="url"
                                        name="jobLink"
                                        placeholder="https://example.com/careers"
                                        value={newApplication.jobLink}
                                        onChange={handleFormChange}
                                    />
                                </div>

                                <div className="form-field full-width">
                                    <ResumeSelectorField
                                        id="dashboard-resume-select"
                                        value={newApplication.resumeId}
                                        onChange={(resumeId) =>
                                            setNewApplication((previous) => ({
                                                ...previous,
                                                resumeId
                                            }))
                                        }
                                        resumes={resumes}
                                        loadingResumes={loadingResumes}
                                        onResumeUploaded={(createdResume) =>
                                            setResumes((previous) => [
                                                createdResume,
                                                ...previous
                                            ])
                                        }
                                        disabled={saving}
                                    />
                                </div>

                                <div className="form-field full-width">
                                    <label htmlFor="notes">
                                        Notes
                                    </label>
                                    <textarea
                                        id="notes"
                                        name="notes"
                                        placeholder="Add any important details..."
                                        value={newApplication.notes}
                                        onChange={handleFormChange}
                                        maxLength={1000}
                                        rows={3}
                                    />
                                </div>
                            </div>

                            {formError && (
                                <div className="form-error" role="alert">
                                    {formError}
                                </div>
                            )}

                            <div className="modal-actions">
                                <button
                                    type="button"
                                    className="cancel-button"
                                    onClick={closeAddForm}
                                    disabled={saving}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="save-button"
                                    disabled={saving}
                                >
                                    {saving ? "Saving..." : "Save Application"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

export default Dashboard;
