
import { useEffect, useMemo, useState } from "react";
import api from "../services/api";
import ApplicationEditModal from "../components/ApplicationEditModal";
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
        fetchApplications();
    }, []);

    // STATUS FILTER OPTIONS
    const statuses = useMemo(() => {
        return [
            ...new Set(
                applications
                    .map((application) => application.status)
                    .filter(Boolean)
            )
        ];
    }, [applications]);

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
                    .includes(searchValue);

            const matchesStatus =
                statusFilter === "All" ||
                application.status === statusFilter;

            return matchesSearch && matchesStatus;
        });
    }, [applications, search, statusFilter]);

    // FORMAT DATE
    const formatDate = (date) => {
        if (!date) return "—";

        const parsedDate = new Date(date);

        if (isNaN(parsedDate.getTime())) return "—";

        return parsedDate.toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });
    };

    // OPEN APPLICATION DETAILS
    function handleApplicationClick(application) {
        setSelectedApplication(application);
    }

    // CLOSE EDIT MODAL
    function handleCloseModal() {
        setSelectedApplication(null);
    }

    // REFRESH AFTER SUCCESSFUL UPDATE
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
                        Manage and track all your job applications.
                    </p>
                </div>
            </header>

            {/* APPLICATIONS CONTENT */}
            <section className="applications-content">

                {/* SEARCH AND STATUS FILTER */}
                <div className="applications-toolbar">

                    <input
                        type="text"
                        placeholder="Search company or role..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        aria-label="Search company or role"
                    />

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

                {/* LOADING STATE */}
                {loading ? (
                    <p className="applications-message">
                        Loading applications...
                    </p>

                ) : error ? (

                    /* ERROR STATE */
                    <p className="applications-error" role="alert">
                        {error}
                    </p>

                ) : filteredApplications.length === 0 ? (

                    /* EMPTY STATE */
                    <div className="applications-message">
                        <h3>No applications found</h3>
                        <p>
                            Try changing your search or status filter.
                        </p>
                    </div>

                ) : (

                    /* APPLICATIONS TABLE */
                    <div className="applications-table-wrapper">

                        <table className="applications-list-table">

                            <thead>
                                <tr>
                                    <th>Company</th>
                                    <th>Role</th>
                                    <th>Status</th>
                                    <th>Applied Date</th>
                                    <th>Deadline</th>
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
                                            {application.companyName}
                                        </td>

                                        <td>
                                            {application.role || "—"}
                                        </td>

                                        <td>
                                            <span className="application-status-badge">
                                                {application.status}
                                            </span>
                                        </td>

                                        <td>
                                            {formatDate(application.applicationDate)}
                                        </td>

                                        <td>
                                            {formatDate(application.deadline)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>

                        </table>

                    </div>
                )}

            </section>

            {/* APPLICATION COUNT */}
            {!loading && !error && (
                <p className="applications-count">
                    Showing {filteredApplications.length} of{" "}
                    {applications.length} applications
                </p>
            )}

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
