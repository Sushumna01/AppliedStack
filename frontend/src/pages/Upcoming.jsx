import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import { getCompanyAvatarColor, getCompanyInitials } from "../utils/resumeUtils";
import {
    computeApplicationStats,
    formatLocalDate,
    getLocalToday,
    parseLocalDate
} from "../utils/applicationStats";
import "./Upcoming.css";

function getCountdownInfo(interviewDate) {
    const today = getLocalToday();
    const diffDays = Math.round(
        (interviewDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
    );

    if (diffDays === 0) return { label: "Today", tone: "urgent" };
    if (diffDays === 1) return { label: "Tomorrow", tone: "urgent" };
    if (diffDays <= 7) return { label: `In ${diffDays} days`, tone: "soon" };
    return { label: `In ${diffDays} days`, tone: "normal" };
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
                const response = await api.get("/applications");
                const data = response.data;
                const applicationList = Array.isArray(data)
                    ? data
                    : data.applications || [];

                if (isMounted) {
                    setApplications(applicationList);
                    setError("");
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

    // SYNCHRONIZED UPCOMING INTERVIEWS FROM SHARED STATS UTILITY
    const { upcomingInterviews, upcomingEventsCount } = useMemo(
        () => computeApplicationStats(applications),
        [applications]
    );

    const thisWeekCount = useMemo(() => {
        const today = getLocalToday();
        const weekOut = new Date(today);
        weekOut.setDate(weekOut.getDate() + 7);

        return upcomingInterviews.filter((app) => {
            const dt = app.interviewDateObj || parseLocalDate(app.interviewDate);
            return dt && dt <= weekOut;
        }).length;
    }, [upcomingInterviews]);

    const formatDate = (value) =>
        formatLocalDate(
            value,
            { day: "numeric", month: "long", year: "numeric" },
            "en-IN"
        );

    const nextInterviewDate = upcomingInterviews[0]
        ? formatDate(upcomingInterviews[0].interviewDate)
        : "None scheduled";

    if (loading) {
        return (
            <div className="upcoming-page">
                <div className="upcoming-header">
                    <div>
                        <h1>Upcoming</h1>
                        <p>Your applications with scheduled upcoming interview dates.</p>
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
                    <h1>Upcoming Interviews</h1>
                    <p>
                        Applications with valid upcoming interview dates ({upcomingEventsCount}{" "}
                        total upcoming {upcomingEventsCount === 1 ? "event" : "events"} across all
                        dates).
                    </p>
                </div>

                <Link to="/applications" className="upcoming-add-link">
                    View Applications →
                </Link>
            </div>

            {/* SUMMARY STATS */}
            <div className="upcoming-summary">
                <div className="upcoming-stat-card purple">
                    <span>Upcoming Interviews</span>
                    <h2>{upcomingInterviews.length}</h2>
                </div>
                <div className="upcoming-stat-card orange">
                    <span>Within Next 7 Days</span>
                    <h2>{thisWeekCount}</h2>
                </div>
                <div className="upcoming-stat-card teal">
                    <span>Next Interview Date</span>
                    <h2 style={{ fontSize: upcomingInterviews.length ? "18px" : "20px" }}>
                        {nextInterviewDate}
                    </h2>
                </div>
            </div>

            {/* ERROR MESSAGE */}
            {error && (
                <div className="upcoming-error" role="alert">
                    {error}
                </div>
            )}

            {/* EMPTY STATE */}
            {!error && upcomingInterviews.length === 0 && (
                <div className="upcoming-empty">
                    <div className="upcoming-empty-icon" aria-hidden="true">
                        📅
                    </div>
                    <h2>No upcoming interviews</h2>
                    <p>
                        When an application has an upcoming interview date (today or in the
                        future), it will appear here with countdown reminders.
                    </p>
                    <Link to="/applications">Go to Applications</Link>
                </div>
            )}

            {/* UPCOMING INTERVIEW CARDS */}
            {!error && upcomingInterviews.length > 0 && (
                <div className="upcoming-list">
                    {upcomingInterviews.map((app) => {
                        const interviewDate =
                            app.interviewDateObj || parseLocalDate(app.interviewDate);
                        const countdown = getCountdownInfo(interviewDate);
                        const monthLabel = interviewDate.toLocaleDateString("en-US", {
                            month: "short"
                        });
                        const dayLabel = String(interviewDate.getDate());

                        return (
                            <div className="upcoming-card" key={app._id}>
                                <div className="upcoming-card-top">
                                    <div className="upcoming-company-head">
                                        <div
                                            className="upcoming-company-avatar"
                                            style={{
                                                background: getCompanyAvatarColor(
                                                    app.companyName
                                                )
                                            }}
                                        >
                                            {getCompanyInitials(app.companyName)}
                                        </div>
                                        <div>
                                            <h3>{app.companyName}</h3>
                                            <p>{app.role}</p>
                                        </div>
                                    </div>

                                    <span className="shortlisted-badge">
                                        {app.status}
                                    </span>
                                </div>

                                <div className="upcoming-date-panel">
                                    <div className="upcoming-date-left">
                                        <div className="upcoming-calendar-chip">
                                            <span>{monthLabel}</span>
                                            <strong>{dayLabel}</strong>
                                        </div>
                                        <div className="upcoming-date-meta">
                                            <span>Interview Date</span>
                                            <strong>{formatDate(app.interviewDate)}</strong>
                                        </div>
                                    </div>

                                    <span className={`countdown-pill ${countdown.tone}`}>
                                        {countdown.label}
                                    </span>
                                </div>

                                <div className="upcoming-card-footer">
                                    {app.resume && (
                                        <span className="upcoming-resume-note">
                                            {app.resume.name}
                                        </span>
                                    )}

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
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

export default Upcoming;
