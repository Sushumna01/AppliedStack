
import { useEffect, useMemo, useState } from "react";
import api from "../services/api";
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
    notes: ""
});

function Dashboard() {
    // APPLICATION DATA
    const [applications, setApplications] = useState([]);

    // ADD APPLICATION FORM
    const [showAddForm, setShowAddForm] = useState(false);
    const [saving, setSaving] = useState(false);
    const [formError, setFormError] = useState("");
    const [newApplication, setNewApplication] = useState(
        getEmptyApplication
    );

    // FETCH APPLICATIONS
    useEffect(() => {
        fetchApplications();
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

    // DASHBOARD STATISTICS
    const totalApplications = applications.length;

    const appliedCount = applications.filter(
        (app) => app.status === "Applied"
    ).length;

    const assessmentCount = applications.filter(
        (app) => app.status === "Assessment"
    ).length;

    const interviewCount = applications.filter(
        (app) => app.status === "Interview"
    ).length;

    const offerCount = applications.filter(
        (app) =>
            app.status === "Offer" ||
            app.status === "Selected"
    ).length;

    const completedCount = applications.filter(
        (app) =>
            app.status === "Rejected" ||
            app.status === "Withdrawn" ||
            app.status === "Offer" ||
            app.status === "Selected"
    ).length;

    const currentMonthCount = applications.filter((app) => {
        if (!app.applicationDate) return false;

        const date = new Date(app.applicationDate);
        const today = new Date();

        return (
            date.getMonth() === today.getMonth() &&
            date.getFullYear() === today.getFullYear()
        );
    }).length;

    // UPCOMING EVENTS COUNT
    const upcomingApplications = useMemo(() => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        return applications
            .flatMap((app) => {
                const events = [];

                if (app.interviewDate) {
                    events.push({
                        ...app,
                        eventDate: app.interviewDate
                    });
                }

                if (app.expectedResponseDate) {
                    events.push({
                        ...app,
                        eventDate: app.expectedResponseDate
                    });
                }

                if (app.deadline) {
                    events.push({
                        ...app,
                        eventDate: app.deadline
                    });
                }

                return events;
            })
            .filter((event) => {
                const date = new Date(event.eventDate);
                return !isNaN(date) && date >= today;
            });
    }, [applications]);

    // STATUS CARDS
    const statusCards = [
        {
            title: "Applied",
            count: appliedCount,
            icon: "✉",
            color: "purple"
        },
        {
            title: "Assessment",
            count: assessmentCount,
            icon: "▤",
            color: "teal"
        },
        {
            title: "Interview",
            count: interviewCount,
            icon: "♙",
            color: "pink"
        },
        {
            title: "Offers",
            count: offerCount,
            icon: "★",
            color: "blue"
        }
    ];

    return (
        <div className="dashboard-page">

            {/* DASHBOARD CONTENT */}
            <div className="dashboard-content">

                {/* APPLICATION STATUS */}
                <section className="dashboard-section">

                    <h2 className="section-title">
                        Application Status
                    </h2>

                    <div className="status-grid">

                        {statusCards.map((card) => (
                            <div
                                className={`status-card ${card.color}`}
                                key={card.title}
                            >
                                <div className="status-icon">
                                    {card.icon}
                                </div>

                                <h3>{card.title}</h3>

                                <p>{card.count}</p>
                            </div>
                        ))}

                    </div>

                </section>

                {/* APPLICATION OVERVIEW */}
                <section className="dashboard-section">

                    <h2 className="section-title">
                        Application Overview
                    </h2>

                    <div className="overview-grid">

                        <div className="overview-card">
                            <span className="overview-icon purple-text">
                                ▰
                            </span>

                            <h3>All Applications</h3>
                            <p>{totalApplications}</p>
                        </div>

                        <div className="overview-card">
                            <span className="overview-icon teal-text">
                                ▦
                            </span>

                            <h3>This Month</h3>
                            <p>{currentMonthCount}</p>
                        </div>

                        <div className="overview-card">
                            <span className="overview-icon pink-text">
                                ◷
                            </span>

                            <h3>Upcoming</h3>
                            <p>{upcomingApplications.length}</p>
                        </div>

                        <div className="overview-card">
                            <span className="overview-icon blue-text">
                                ✓
                            </span>

                            <h3>Completed</h3>
                            <p>{completedCount}</p>
                        </div>

                        {/* ADD APPLICATION BUTTON */}
                        <button
                            type="button"
                            className="overview-add-card"
                            onClick={() => setShowAddForm(true)}
                            aria-label="Add new application"
                        >
                            <span>+</span>
                        </button>

                    </div>

                </section>

            </div>

            {/* APPLICATION PROGRESS PANEL */}
            <aside className="right-panel">

                <button
                    type="button"
                    className="add-application-card"
                    onClick={() => setShowAddForm(true)}
                >
                    <div className="add-circle">+</div>

                    <h3>Add New Application</h3>

                    <p>
                        Keep track of your next career opportunity.
                    </p>
                </button>

                <div className="right-widget">

                    <h3>Application Progress</h3>

                    <div className="progress-info">
                        <span>
                            {completedCount} of {totalApplications} applications completed
                        </span>
                    </div>

                    <div className="progress-track">
                        <div
                            className="progress-fill"
                            style={{
                                width: totalApplications
                                    ? `${(completedCount / totalApplications) * 100}%`
                                    : "0%"
                            }}
                        />
                    </div>

                    <p className="progress-caption">
                        {totalApplications
                            ? `${Math.round(
                                (completedCount / totalApplications) * 100
                            )}% completed`
                            : "Your progress will appear here"}
                    </p>

                </div>

            </aside>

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

                        {/* MODAL HEADER */}
                        <div className="modal-header">

                            <div>
                                <h2 id="add-application-title">
                                    Add New Application
                                </h2>

                                <p>
                                    Enter the details of your internship or job.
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

                        {/* APPLICATION FORM */}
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
