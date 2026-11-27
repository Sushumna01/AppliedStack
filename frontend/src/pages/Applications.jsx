import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import ApplicationEditModal from "../components/ApplicationEditModal";
import { getCompanyAvatarColor, getCompanyInitials } from "../utils/resumeUtils";
import {
    APPLICATION_STATUSES,
    computeApplicationStats,
    formatLocalDate
} from "../utils/applicationStats";
import "./Applications.css";

function Applications() {
    const [applications, setApplications] = useState([]);
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("All");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [selectedApplication, setSelectedApplication] = useState(null);

    // FETCH APPLICATIONS
    async function fetchApplications() {
        try {
            setError("");

            const response = await api.get("/applications");
            const data = response.data;
            const applicationList = Array.isArray(data)
                ? data
                : data.applications || [];

            setApplications(applicationList);
        } catch (err) {
            console.error("Error fetching applications:", err);

            setError(
                err.response?.data?.message ||
                "Unable to load applications. Please try again."
            );
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        let active = true;

        async function loadInitial() {
            try {
                const response = await api.get("/applications");
                if (!active) return;

                const data = response.data;
                const applicationList = Array.isArray(data)
                    ? data
                    : data.applications || [];

                setApplications(applicationList);
                setError("");
            } catch (err) {
                if (!active) return;
                console.error("Error fetching applications:", err);
                setError(
                    err.response?.data?.message ||
                    "Unable to load applications. Please try again."
                );
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        }

        loadInitial();

        return () => {
            active = false;
        };
    }, []);

    // STATUS COUNTS & FILTER OPTIONS (SYNCHRONIZED WITH DASHBOARD)
    const { statusCounts } = useMemo(
        () => computeApplicationStats(applications),
        [applications]
    );

    const statuses = useMemo(() => {
        return APPLICATION_STATUSES.filter((status) => statusCounts[status] > 0);
    }, [statusCounts]);

    // SEARCH AND FILTER APPLICATIONS
    const filteredApplications = useMemo(() => {
        return applications.filter((application) => {
            const searchValue = search.trim().toLowerCase();

            const matchesSearch =
                application.companyName
                    ?.toLowerCase()
                    .includes(searchValue) ||
                application.role
                    ?.toLowerCase()
                    .includes(searchValue) ||
                application.resume?.name
                    ?.toLowerCase()
                    .includes(searchValue);

            const matchesStatus =
                statusFilter === "All" ||
                application.status === statusFilter;

            return matchesSearch && matchesStatus;
        });
    }, [applications, search, statusFilter]);

    // FORMAT DATE (TIMEZONE-SAFE LOCAL CALENDAR)
    const formatDate = (date) => formatLocalDate(date);

    function handleApplicationClick(application) {
        setSelectedApplication(application);
    }

    function handleCloseModal() {
        setSelectedApplication(null);
    }

    async function handleApplicationUpdated() {
        await fetchApplications();
        setSelectedApplication(null);
    }

    return (
        <div className="applications-page">
            {/* PAGE HEADER */}
            <header className="applications-header">
                <div>
                    <h1>My Applications</h1>
                    <p>
                        Search, filter, and update all your job and internship applications.
                    </p>
                </div>

                <div className="applications-header-badges">
                    <span className="apps-total-pill">
                        {applications.length}{" "}
                        {applications.length === 1 ? "Application" : "Applications"}
                    </span>
                    <Link to="/resumes" className="apps-resumes-link">
                        Manage Resumes →
                    </Link>
                </div>
            </header>

            {/* APPLICATIONS CONTENT */}
            <section className="applications-content">
                {/* SEARCH AND STATUS FILTER */}
                <div className="applications-toolbar">
                    <div className="apps-search-box">
                        <svg
                            className="apps-search-icon"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                        >
                            <circle cx="11" cy="11" r="8" />
                            <line x1="21" y1="21" x2="16.65" y2="16.65" />
                        </svg>
                        <input
                            type="text"
                            placeholder="Search company, role, or attached resume..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            aria-label="Search company or role"
                        />
                        {search && (
                            <button
                                type="button"
                                className="apps-clear-search"
                                onClick={() => setSearch("")}
                                aria-label="Clear search"
                            >
                                ×
                            </button>
                        )}
                    </div>

                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        aria-label="Filter by application status"
                    >
                        <option value="All">All statuses</option>

                        {statuses.map((status) => (
                            <option key={status} value={status}>
                                {status}
                            </option>
                        ))}
                    </select>
                </div>

                {/* QUICK STATUS FILTER CHIPS */}
                {statuses.length > 0 && (
                    <div className="apps-filter-chips">
                        <button
                            type="button"
                            className={`apps-filter-chip ${
                                statusFilter === "All" ? "active" : ""
                            }`}
                            onClick={() => setStatusFilter("All")}
                        >
                            All ({applications.length})
                        </button>
                        {statuses.map((status) => (
                            <button
                                key={status}
                                type="button"
                                className={`apps-filter-chip ${
                                    statusFilter === status ? "active" : ""
                                }`}
                                onClick={() => setStatusFilter(status)}
                            >
                                {status} ({statusCounts[status]})
                            </button>
                        ))}
                    </div>
                )}

                {/* LOADING STATE */}
                {loading ? (
                    <p className="applications-message">
                        Loading applications...
                    </p>
                ) : error ? (
                    <p className="applications-error" role="alert">
                        {error}
                    </p>
                ) : filteredApplications.length === 0 ? (
                    <div className="applications-message">
                        <h3>No applications found</h3>
                        <p>
                            {applications.length === 0
                                ? "Add your first job or internship application from the Dashboard."
                                : "Try changing your search or status filter."}
                        </p>
                    </div>
                ) : (
                    <div className="applications-table-wrapper">
                        <table className="applications-list-table">
                            <thead>
                                <tr>
                                    <th>Company</th>
                                    <th>Role</th>
                                    <th>Status</th>
                                    <th>Resume</th>
                                    <th>Applied Date</th>
                                    <th>Deadline</th>
                                    <th>Action</th>
                                </tr>
                            </thead>

                            <tbody>
                                {filteredApplications.map((application) => (
                                    <tr
                                        key={application._id}
                                        onClick={() =>
                                            handleApplicationClick(application)
                                        }
                                        className="clickable-application-row"
                                        title="Click to view or edit application"
                                    >
                                        <td>
                                            <div className="apps-company-cell">
                                                <span
                                                    className="apps-company-avatar"
                                                    style={{
                                                        background:
                                                            getCompanyAvatarColor(
                                                                application.companyName
                                                            )
                                                    }}
                                                >
                                                    {getCompanyInitials(
                                                        application.companyName
                                                    )}
                                                </span>
                                                <span className="apps-company-name">
                                                    {application.companyName}
                                                </span>
                                            </div>
                                        </td>

                                        <td>{application.role || "—"}</td>

                                        <td>
                                            <span
                                                className={`application-status-badge ${String(
                                                    application.status || "applied"
                                                ).toLowerCase()}`}
                                            >
                                                {application.status}
                                            </span>
                                        </td>

                                        <td>
                                            {application.resume ? (
                                                <span className="apps-resume-pill">
                                                    {application.resume.name}
                                                </span>
                                            ) : (
                                                <span className="apps-resume-pill empty">
                                                    No resume attached
                                                </span>
                                            )}
                                        </td>

                                        <td>{formatDate(application.applicationDate)}</td>

                                        <td>{formatDate(application.deadline)}</td>

                                        <td>
                                            <button
                                                type="button"
                                                className="apps-edit-btn"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleApplicationClick(
                                                        application
                                                    );
                                                }}
                                            >
                                                Edit
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {!loading && !error && (
                    <p className="applications-count">
                        Showing {filteredApplications.length} of{" "}
                        {applications.length} applications
                    </p>
                )}
            </section>

            {/* EDIT APPLICATION MODAL */}
            {selectedApplication && (
                <ApplicationEditModal
                    application={selectedApplication}
                    onClose={handleCloseModal}
                    onSaved={handleApplicationUpdated}
                />
            )}
        </div>
    );
}

export default Applications;
