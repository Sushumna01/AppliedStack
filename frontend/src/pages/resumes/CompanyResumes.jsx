import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../../services/api";
import ApplicationEditModal from "../../components/ApplicationEditModal";
import ResumeUploadModal from "../../components/ResumeUploadModal";
import {
    downloadResumeFile,
    formatFileSize,
    getCompanyAvatarColor,
    getCompanyInitials,
    viewResumeFile
} from "../../utils/resumeUtils";
import { formatLocalDate } from "../../utils/applicationStats";
import "./Resumes.css";

function formatDate(value) {
    return formatLocalDate(value);
}

function getStatusClass(status) {
    return String(status || "applied").trim().toLowerCase();
}

function CompanyResumes() {
    const { companyName } = useParams();
    const decodedCompany = decodeURIComponent(companyName || "");

    const [displayCompany, setDisplayCompany] = useState(decodedCompany);
    const [applications, setApplications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [actionMessage, setActionMessage] = useState({ type: "", text: "" });

    const [selectedApp, setSelectedApp] = useState(null);
    const [editingApp, setEditingApp] = useState(null);
    const [showUploadModal, setShowUploadModal] = useState(false);

    const fetchCompanyDetails = async () => {
        try {
            const response = await api.get(
                `/resumes/companies/${encodeURIComponent(decodedCompany)}`
            );
            setDisplayCompany(response.data.companyName || decodedCompany);
            setApplications(response.data.applications || []);
            setError("");
        } catch (err) {
            setError(
                err.response?.data?.message ||
                    "Unable to load company resume details."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        let active = true;

        async function loadInitial() {
            try {
                const response = await api.get(
                    `/resumes/companies/${encodeURIComponent(decodedCompany)}`
                );
                if (!active) return;
                setDisplayCompany(response.data.companyName || decodedCompany);
                setApplications(response.data.applications || []);
                setError("");
            } catch (err) {
                if (!active) return;
                setError(
                    err.response?.data?.message ||
                        "Unable to load company resume details."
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
    }, [decodedCompany]);

    const attachedCount = useMemo(
        () => applications.filter((app) => Boolean(app.resume)).length,
        [applications]
    );

    const uniqueResumeCount = useMemo(() => {
        const ids = new Set(
            applications
                .filter((app) => app.resume)
                .map((app) => String(app.resume._id || app.resume.id))
        );
        return ids.size;
    }, [applications]);

    const handleViewResume = async (resume, event) => {
        if (event) event.stopPropagation();
        try {
            setActionMessage({ type: "", text: "" });
            await viewResumeFile(resume);
        } catch (err) {
            setActionMessage({
                type: "error",
                text:
                    err.response?.data?.message ||
                    "Unable to open this resume file."
            });
        }
    };

    const handleDownloadResume = async (resume, event) => {
        if (event) event.stopPropagation();
        try {
            setActionMessage({ type: "", text: "" });
            await downloadResumeFile(resume);
        } catch (err) {
            setActionMessage({
                type: "error",
                text:
                    err.response?.data?.message ||
                    "Unable to download this resume file."
            });
        }
    };

    const handleApplicationSaved = async () => {
        await fetchCompanyDetails();
        setEditingApp(null);
        setSelectedApp(null);
        setActionMessage({
            type: "success",
            text: "Application and resume association updated."
        });
    };

    if (loading) {
        return (
            <div className="resumes-page">
                <Link to="/resumes" className="resumes-breadcrumb-link">
                    ← Back to Resumes
                </Link>
                <div className="resumes-empty-card">
                    <h3>Loading {decodedCompany} applications...</h3>
                </div>
            </div>
        );
    }

    return (
        <div className="resumes-page">
            <Link to="/resumes" className="resumes-breadcrumb-link">
                ← Back to Resumes
            </Link>

            {/* COMPANY HERO */}
            <section className="company-hero-card">
                <div className="company-hero-identity">
                    <div
                        className="company-hero-avatar"
                        style={{ background: getCompanyAvatarColor(displayCompany) }}
                    >
                        {getCompanyInitials(displayCompany)}
                    </div>
                    <div>
                        <h1>{displayCompany}</h1>
                        <p>
                            {applications.length}{" "}
                            {applications.length === 1 ? "role applied" : "roles applied"} •{" "}
                            {attachedCount} with resume attached ({uniqueResumeCount}{" "}
                            unique {uniqueResumeCount === 1 ? "resume" : "resumes"})
                        </p>
                    </div>
                </div>

                <div className="resumes-header-actions">
                    <button
                        type="button"
                        className="resume-btn-secondary"
                        onClick={() => setShowUploadModal(true)}
                    >
                        + Upload Resume
                    </button>
                    <Link to="/applications" className="resume-btn-primary">
                        All Applications
                    </Link>
                </div>
            </section>

            {error && (
                <div className="resumes-alert error" role="alert">
                    <span>{error}</span>
                    <button
                        type="button"
                        className="resume-btn-secondary"
                        onClick={() => {
                            setLoading(true);
                            fetchCompanyDetails();
                        }}
                    >
                        Retry
                    </button>
                </div>
            )}

            {actionMessage.text && (
                <div
                    className={`resumes-alert ${actionMessage.type}`}
                    role={actionMessage.type === "error" ? "alert" : "status"}
                >
                    <span>{actionMessage.text}</span>
                </div>
            )}

            {/* APPLICATIONS FOR THIS COMPANY */}
            {!error && applications.length === 0 ? (
                <div className="resumes-empty-card">
                    <h3>No applications found for {displayCompany}</h3>
                    <p>
                        Applications added for {displayCompany} will appear here with their
                        associated resume details.
                    </p>
                    <Link to="/resumes" className="resume-btn-primary">
                        Back to Companies
                    </Link>
                </div>
            ) : (
                <section className="company-applications-table-card">
                    <div className="resumes-section-top">
                        <div>
                            <h2>Applications & Submitted Resumes</h2>
                            <p>
                                Click any role to inspect full resume details, or change the
                                attached resume.
                            </p>
                        </div>
                    </div>

                    <div className="company-table-wrap">
                        <table className="company-roles-table">
                            <thead>
                                <tr>
                                    <th>Job Role</th>
                                    <th>Applied Date</th>
                                    <th>Status</th>
                                    <th>Resume Submitted</th>
                                    <th>File Name</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {applications.map((app) => (
                                    <tr
                                        key={app._id}
                                        onClick={() => setSelectedApp(app)}
                                        title="Click to view application and resume details"
                                    >
                                        <td className="role-title-cell">
                                            <strong>{app.role}</strong>
                                        </td>

                                        <td>{formatDate(app.applicationDate)}</td>

                                        <td>
                                            <span
                                                className={`status-pill ${getStatusClass(
                                                    app.status
                                                )}`}
                                            >
                                                {app.status}
                                            </span>
                                        </td>

                                        <td>
                                            {app.resume ? (
                                                <div className="resume-cell-info">
                                                    <strong>{app.resume.name}</strong>
                                                    <span>
                                                        {String(
                                                            app.resume.fileType || ""
                                                        ).toUpperCase()}{" "}
                                                        •{" "}
                                                        {formatFileSize(
                                                            app.resume.fileSize
                                                        )}
                                                    </span>
                                                </div>
                                            ) : (
                                                <span className="no-resume-badge">
                                                    No resume attached.
                                                </span>
                                            )}
                                        </td>

                                        <td>
                                            {app.resume ? (
                                                app.resume.originalFileName
                                            ) : (
                                                <span style={{ color: "#8093b0" }}>—</span>
                                            )}
                                        </td>

                                        <td>
                                            <div
                                                className="company-role-actions"
                                                onClick={(e) => e.stopPropagation()}
                                            >
                                                {app.resume && (
                                                    <>
                                                        <button
                                                            type="button"
                                                            className="resume-btn-ghost"
                                                            onClick={(e) =>
                                                                handleViewResume(
                                                                    app.resume,
                                                                    e
                                                                )
                                                            }
                                                        >
                                                            {app.resume.fileType === "pdf"
                                                                ? "View"
                                                                : "Open"}
                                                        </button>
                                                        <button
                                                            type="button"
                                                            className="resume-btn-ghost"
                                                            onClick={(e) =>
                                                                handleDownloadResume(
                                                                    app.resume,
                                                                    e
                                                                )
                                                            }
                                                        >
                                                            Download
                                                        </button>
                                                    </>
                                                )}

                                                <button
                                                    type="button"
                                                    className="resume-btn-secondary"
                                                    onClick={() => setEditingApp(app)}
                                                >
                                                    {app.resume
                                                        ? "Change Resume"
                                                        : "Attach Resume"}
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </section>
            )}

            {/* APPLICATION & RESUME DETAIL MODAL */}
            {selectedApp && (
                <div
                    className="resume-modal-overlay"
                    onClick={() => setSelectedApp(null)}
                >
                    <div
                        className="resume-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="company-app-detail-title"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="resume-modal-header">
                            <div>
                                <h2 id="company-app-detail-title">{selectedApp.role}</h2>
                                <p>
                                    {selectedApp.companyName} • Applied{" "}
                                    {formatDate(selectedApp.applicationDate)}
                                </p>
                            </div>
                            <button
                                type="button"
                                className="resume-modal-close"
                                onClick={() => setSelectedApp(null)}
                                aria-label="Close application details"
                            >
                                ×
                            </button>
                        </div>

                        <div className="app-detail-grid">
                            <div className="app-detail-item">
                                <span>Company</span>
                                <strong>{selectedApp.companyName}</strong>
                            </div>
                            <div className="app-detail-item">
                                <span>Status</span>
                                <strong>{selectedApp.status}</strong>
                            </div>
                            <div className="app-detail-item">
                                <span>Deadline</span>
                                <strong>{formatDate(selectedApp.deadline)}</strong>
                            </div>
                            <div className="app-detail-item">
                                <span>Interview Date</span>
                                <strong>{formatDate(selectedApp.interviewDate)}</strong>
                            </div>
                            {selectedApp.jobLink && (
                                <div className="app-detail-item full">
                                    <span>Job Link</span>
                                    <a
                                        href={selectedApp.jobLink}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        style={{ color: "#2875e8", fontSize: "13px" }}
                                    >
                                        {selectedApp.jobLink}
                                    </a>
                                </div>
                            )}
                            {selectedApp.notes && (
                                <div className="app-detail-item full">
                                    <span>Notes</span>
                                    <p>{selectedApp.notes}</p>
                                </div>
                            )}
                        </div>

                        <div className="app-detail-resume-box">
                            <div>
                                <span
                                    style={{
                                        display: "block",
                                        fontSize: "11px",
                                        fontWeight: 700,
                                        textTransform: "uppercase",
                                        color: "#647b9e",
                                        marginBottom: "4px"
                                    }}
                                >
                                    Resume Submitted
                                </span>
                                {selectedApp.resume ? (
                                    <div>
                                        <strong style={{ display: "block", fontSize: "14px" }}>
                                            {selectedApp.resume.name}
                                        </strong>
                                        <span style={{ fontSize: "12px", color: "#52668c" }}>
                                            {selectedApp.resume.originalFileName} •{" "}
                                            {formatFileSize(selectedApp.resume.fileSize)}
                                        </span>
                                    </div>
                                ) : (
                                    <strong style={{ color: "#52668c", fontSize: "13px" }}>
                                        No resume attached.
                                    </strong>
                                )}
                            </div>

                            {selectedApp.resume && (
                                <div className="company-role-actions">
                                    <button
                                        type="button"
                                        className="resume-btn-ghost"
                                        onClick={() => handleViewResume(selectedApp.resume)}
                                    >
                                        {selectedApp.resume.fileType === "pdf"
                                            ? "View"
                                            : "Open"}
                                    </button>
                                    <button
                                        type="button"
                                        className="resume-btn-primary"
                                        onClick={() =>
                                            handleDownloadResume(selectedApp.resume)
                                        }
                                    >
                                        Download
                                    </button>
                                </div>
                            )}
                        </div>

                        <div className="resume-modal-actions">
                            <button
                                type="button"
                                className="resume-btn-secondary"
                                onClick={() => setSelectedApp(null)}
                            >
                                Close
                            </button>
                            <button
                                type="button"
                                className="resume-btn-primary"
                                onClick={() => {
                                    const target = selectedApp;
                                    setSelectedApp(null);
                                    setEditingApp(target);
                                }}
                            >
                                {selectedApp.resume ? "Change Resume" : "Attach Resume"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* EDIT APPLICATION MODAL */}
            {editingApp && (
                <ApplicationEditModal
                    application={editingApp}
                    onClose={() => setEditingApp(null)}
                    onSaved={handleApplicationSaved}
                />
            )}

            {/* UPLOAD RESUME MODAL */}
            {showUploadModal && (
                <ResumeUploadModal
                    onClose={() => setShowUploadModal(false)}
                    onUploaded={(created) => {
                        setActionMessage({
                            type: "success",
                            text: `"${created.name}" uploaded. Click "Attach Resume" or "Change Resume" on a role to link it.`
                        });
                    }}
                />
            )}
        </div>
    );
}

export default CompanyResumes;
