
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import "./Upcoming.css";

// Parse YYYY-MM-DD as a local date to avoid timezone shifting.
function parseLocalDate(value) {
    if (!value) return null;

    const datePart = String(value).slice(0, 10);
    const [year, month, day] = datePart.split("-").map(Number);

    if (!year || !month || !day) return null;

    const date = new Date(year, month - 1, day);

    // Reject invalid calendar dates.
    if (
        date.getFullYear() !== year ||
        date.getMonth() !== month - 1 ||
        date.getDate() !== day
    ) {
        return null;
    }

    return date;
}

function Upcoming() {
    const [applications, setApplications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // FETCH APPLICATIONS
    useEffect(() => {
        let isMounted = true;

        const fetchApplications = async () => {
            try {
                setLoading(true);
                setError("");

                const response = await api.get("/applications");

                const data = response.data;

                const applicationList = Array.isArray(data)
                    ? data
                    : data.applications || [];

                if (isMounted) {
                    setApplications(applicationList);
                }
            } catch (err) {
                console.error("Error fetching applications:", err);

                if (isMounted) {
                    setError(
                        err.response?.data?.message ||
                        "Unable to load your upcoming applications."
                    );
                }
            } finally {
                if (isMounted) {
                    setLoading(false);
                }
            }
        };

        fetchApplications();

        return () => {
            isMounted = false;
        };
    }, []);

    // FILTER AND SORT UPCOMING INTERVIEWS
    const upcomingApplications = useMemo(() => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        return applications
            .filter((app) => {
                const isShortlisted =
                    String(app.status || "").trim().toLowerCase() ===
                    "shortlisted";

                const interviewDate = parseLocalDate(app.interviewDate);

                return (
                    isShortlisted &&
                    interviewDate !== null &&
                    interviewDate >= today
                );
            })
            .sort((a, b) => {
                return (
                    parseLocalDate(a.interviewDate) -
                    parseLocalDate(b.interviewDate)
                );
            });
    }, [applications]);

    // FORMAT DATE
    const formatDate = (value) => {
        const date = parseLocalDate(value);

        if (!date) return "Date not available";

        return date.toLocaleDateString("en-IN", {
            day: "numeric",
            month: "long",
            year: "numeric"
        });
    };

    // LOADING STATE
    if (loading) {
        return (
            <div className="upcoming-page">
                <div className="upcoming-header">
                    <div>
                        <h1>Upcoming</h1>
                        <p>Your shortlisted applications and upcoming interviews.</p>
                    </div>
                </div>

                <div className="upcoming-empty">
                    Loading upcoming interviews...
                </div>
            </div>
        );
    }

    return (
        <div className="upcoming-page">

            {/* PAGE HEADER */}
            <div className="upcoming-header">
                <div>
                    <h1>Upcoming</h1>
                    <p>
                        Your shortlisted applications and upcoming interviews.
                    </p>
                </div>

                <Link
                    to="/applications"
                    className="upcoming-add-link"
                >
                    View Applications
                </Link>
            </div>

            {/* UPCOMING INTERVIEW COUNT */}
            <div className="upcoming-summary">
                <div className="upcoming-stat-card">
                    <span>Upcoming Interviews</span>
                    <h2>{upcomingApplications.length}</h2>
                </div>
            </div>

            {/* ERROR MESSAGE */}
            {error && (
                <div className="upcoming-error" role="alert">
                    {error}
                </div>
            )}

            {/* EMPTY STATE */}
            {!error && upcomingApplications.length === 0 && (
                <div className="upcoming-empty">
                    <h2>No upcoming interviews</h2>

                    <p>
                        When an application is shortlisted and an interview
                        date is added, it will appear here.
                    </p>

                    <Link to="/applications">
                        Go to Applications
                    </Link>
                </div>
            )}

            {/* UPCOMING INTERVIEW CARDS */}
            {!error && upcomingApplications.length > 0 && (
                <div className="upcoming-list">

                    {upcomingApplications.map((app) => (
                        <div
                            className="upcoming-card"
                            key={app._id}
                        >

                            <div className="upcoming-card-top">
                                <div>
                                    <h3>{app.companyName}</h3>
                                    <p>{app.role}</p>
                                </div>

                                <span className="shortlisted-badge">
                                    Shortlisted
                                </span>
                            </div>

                            <div className="upcoming-date">
                                <span>Interview Date</span>

                                <strong>
                                    {formatDate(app.interviewDate)}
                                </strong>
                            </div>

                            {app.jobLink && (
                                <a
                                    href={app.jobLink}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="upcoming-job-link"
                                >
                                    View Job Details ↗
                                </a>
                            )}

                        </div>
                    ))}

                </div>
            )}

        </div>
    );
}

export default Upcoming;
