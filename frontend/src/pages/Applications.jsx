
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import "./Applications.css";

function Applications() {
    const [applications, setApplications] = useState([]);
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("All");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchApplications = async () => {
            try {
                const response = await api.get("/applications");
                setApplications(response.data.applications || []);
            } catch (err) {
                console.error("Error fetching applications:", err);
                setError("Unable to load applications. Please try again.");
            } finally {
                setLoading(false);
            }
        };

        fetchApplications();
    }, []);

    const statuses = useMemo(() => {
        return [
            ...new Set(
                applications
                    .map((application) => application.status)
                    .filter(Boolean)
            )
        ];
    }, [applications]);

    const filteredApplications = useMemo(() => {
        return applications.filter((application) => {
            const matchesSearch =
                application.companyName?.toLowerCase().includes(search.toLowerCase()) ||
                application.role?.toLowerCase().includes(search.toLowerCase());

            const matchesStatus =
                statusFilter === "All" ||
                application.status === statusFilter;

            return matchesSearch && matchesStatus;
        });
    }, [applications, search, statusFilter]);

    const formatDate = (date) => {
        if (!date) return "—";

        return new Date(date).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });
    };

    return (
        <div className="applications-layout">
            <aside className="applications-sidebar">
                <h2>AppliedStack</h2>

                <nav>
                    <Link to="/dashboard">Dashboard</Link>
                    <Link to="/applications" className="active">
                        Applications
                    </Link>
                </nav>
            </aside>

            <main className="applications-main">
                <header className="applications-header">
                    <div>
                        <h1>My Applications</h1>
                        <p>Manage and track all your job applications.</p>
                    </div>

                    <Link to="/dashboard" className="back-dashboard-btn">
                        Back to Dashboard
                    </Link>
                </header>

                <section className="applications-content">
                    <div className="applications-toolbar">
                        <input
                            type="text"
                            placeholder="Search company or role..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />

                        <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                        >
                            <option value="All">All statuses</option>

                            {statuses.map((status) => (
                                <option key={status} value={status}>
                                    {status}
                                </option>
                            ))}
                        </select>
                    </div>

                    {loading ? (
                        <p className="applications-message">
                            Loading applications...
                        </p>
                    ) : error ? (
                        <p className="applications-error">{error}</p>
                    ) : filteredApplications.length === 0 ? (
                        <p className="applications-message">
                            No applications found.
                        </p>
                    ) : (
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
                                        <tr key={application._id}>
                                            <td>{application.companyName}</td>
                                            <td>{application.role || "—"}</td>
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

                <p className="applications-count">
                    Showing {filteredApplications.length} of {applications.length} applications
                </p>
            </main>
        </div>
    );
}

export default Applications;
