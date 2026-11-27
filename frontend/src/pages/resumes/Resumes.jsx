import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../../services/api";
import ResumeUploadModal from "../../components/ResumeUploadModal";
import {
    downloadResumeFile,
    formatFileSize,
    getCompanyAvatarColor,
    getCompanyInitials,
    viewResumeFile
} from "../../utils/resumeUtils";
import "./Resumes.css";

function formatShortDate(value) {
    if (!value) return "—";
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return "—";
    return parsed.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}

function Resumes() {
    const [companies, setCompanies] = useState([]);
    const [resumes, setResumes] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [actionMessage, setActionMessage] = useState({ type: "", text: "" });
    const [showUploadModal, setShowUploadModal] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);

    const navigate = useNavigate();

    const fetchData = async () => {
        try {
            const [companiesRes, resumesRes] = await Promise.all([
                api.get("/resumes/companies"),
                api.get("/resumes")
            ]);

            setCompanies(companiesRes.data.companies || []);
            setResumes(resumesRes.data.resumes || []);
            setError("");
        } catch (err) {
            setError(
                err.response?.data?.message ||
                    "Unable to load your resume workspace. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        let active = true;

        async function loadInitial() {
            try {
                const [companiesRes, resumesRes] = await Promise.all([
                    api.get("/resumes/companies"),
                    api.get("/resumes")
                ]);

                if (!active) return;
                setCompanies(companiesRes.data.companies || []);
                setResumes(resumesRes.data.resumes || []);
                setError("");
            } catch (err) {
                if (!active) return;
                setError(
                    err.response?.data?.message ||
                        "Unable to load your resume workspace. Please try again."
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

    const filteredCompanies = useMemo(() => {
        const query = search.trim().toLowerCase();
        if (!query) return companies;

        return companies.filter((company) => {
            const nameMatch = company.companyName.toLowerCase().includes(query);
            const roleMatch = (company.rolesPreview || []).some((role) =>
                role.toLowerCase().includes(query)
            );
            const resumeMatch = (company.resumes || []).some((res) =>
                res.name.toLowerCase().includes(query)
            );
            return nameMatch || roleMatch || resumeMatch;
        });
    }, [companies, search]);

    const attachedTotal = useMemo(
        () =>
            companies.reduce(
                (sum, company) => sum + (company.attachedApplicationsCount || 0),
                0
            ),
        [companies]
    );

    const handleResumeUploaded = async (createdResume) => {
        await fetchData();
        setActionMessage({
            type: "success",
            text: `"${createdResume.name}" uploaded to your resume library.`
        });
    };

    const handleViewResume = async (resume) => {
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

    const handleDownloadResume = async (resume) => {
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

    const handleConfirmDelete = async () => {
        if (!deleteTarget) return;
        const resumeId = deleteTarget._id || deleteTarget.id;

        try {
            setDeleting(true);
            setActionMessage({ type: "", text: "" });

            const needsForce = (deleteTarget.applicationCount || 0) > 0;
            const endpoint = needsForce
                ? `/resumes/${resumeId}?force=true`
                : `/resumes/${resumeId}`;

            const response = await api.delete(endpoint);
            setDeleteTarget(null);
            await fetchData();
            setActionMessage({
                type: "success",
                text: response.data.message || "Resume deleted successfully."
            });
        } catch (err) {
            setActionMessage({
                type: "error",
                text:
                    err.response?.data?.message ||
                    "Unable to delete resume. Please try again."
            });
            setDeleteTarget(null);
        } finally {
            setDeleting(false);
        }
    };

    if (loading) {
        return (
            <div className="resumes-page">
                <header className="resumes-header">
                    <div>
                        <h1>Resumes</h1>
                        <p>Organize resume versions and track submissions by company.</p>
                    </div>
                </header>
                <div className="resumes-empty-card">
                    <h3>Loading resumes workspace...</h3>
                    <p>Fetching your companies and uploaded resume versions.</p>
                </div>
            </div>
        );
    }

    return (
        <div className="resumes-page">
            <header className="resumes-header">
                <div>
                    <h1>Resumes</h1>
                    <p>
                        Manage your resume versions and see which resume was submitted for each
                        company and role.
                    </p>
                </div>

                <div className="resumes-header-actions">
                    <button
                        type="button"
                        className="resume-btn-primary"
                        onClick={() => setShowUploadModal(true)}
                    >
                        + Upload Resume
                    </button>
                </div>
            </header>

            {error && (
                <div className="resumes-alert error" role="alert">
                    <span>{error}</span>
                    <button
                        type="button"
                        className="resume-btn-secondary"
                        onClick={() => {
                            setLoading(true);
                            fetchData();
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

            {/* SUMMARY STATS */}
            <div className="resumes-stats-grid">
                <div className="resumes-stat-card">
                    <span>Companies Applied</span>
                    <strong>{companies.length}</strong>
                </div>
                <div className="resumes-stat-card">
                    <span>Uploaded Resume Versions</span>
                    <strong>{resumes.length}</strong>
                </div>
                <div className="resumes-stat-card">
                    <span>Applications With Resume</span>
                    <strong>{attachedTotal}</strong>
                </div>
            </div>

            {/* COMPANY-WISE RESUMES SECTION */}
            <section className="resumes-section">
                <div className="resumes-section-top">
                    <div>
                        <h2>Companies & Submitted Resumes</h2>
                        <p>
                            Select a company to inspect every role and the exact resume version
                            submitted.
                        </p>
                    </div>

                    {companies.length > 0 && (
                        <input
                            type="text"
                            className="resumes-search-input"
                            placeholder="Search company, role, or resume..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            aria-label="Search companies"
                        />
                    )}
                </div>

                {companies.length === 0 ? (
                    <div className="resumes-empty-card">
                        <h3>No company applications yet</h3>
                        <p>
                            Company cards are generated automatically from your applications. Add
                            an application on the Dashboard to start tracking company-wise
                            resumes.
                        </p>
                        <Link to="/dashboard" className="resume-btn-primary">
                            Go to Dashboard
                        </Link>
                    </div>
                ) : filteredCompanies.length === 0 ? (
                    <div className="resumes-empty-card">
                        <h3>No matching companies</h3>
                        <p>Try clearing or adjusting your search query.</p>
                    </div>
                ) : (
                    <div className="companies-grid">
                        {filteredCompanies.map((company) => {
                            const companyUrl = `/resumes/${encodeURIComponent(
                                company.companyName
                            )}`;

                            return (
                                <article
                                    key={company.companyName}
                                    className="company-resume-card"
                                    onClick={() => navigate(companyUrl)}
                                >
                                    <div className="company-card-top">
                                        <div
                                            className="company-avatar-badge"
                                            style={{
                                                background: getCompanyAvatarColor(
                                                    company.companyName
                                                )
                                            }}
                                        >
                                            {getCompanyInitials(company.companyName)}
                                        </div>

                                        <div className="company-card-title">
                                            <h3>{company.companyName}</h3>
                                            <p>
                                                {(company.rolesPreview || []).join(" • ") ||
                                                    "No roles listed"}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="company-card-metrics">
                                        <div className="company-metric">
                                            <span>Roles Applied</span>
                                            <strong>{company.applicationCount}</strong>
                                        </div>
                                        <div className="company-metric">
                                            <span>Resumes Associated</span>
                                            <strong>{company.resumeCount}</strong>
                                        </div>
                                    </div>

                                    <div className="company-resume-pills">
                                        {company.resumes.length > 0 ? (
                                            <>
                                                {company.resumes.slice(0, 2).map((res) => (
                                                    <span
                                                        key={res._id || res.id}
                                                        className="resume-mini-pill"
                                                    >
                                                        {res.name}
                                                    </span>
                                                ))}
                                                {company.resumes.length > 2 && (
                                                    <span className="resume-mini-pill muted">
                                                        +{company.resumes.length - 2} more
                                                    </span>
                                                )}
                                            </>
                                        ) : (
                                            <span className="resume-mini-pill muted">
                                                No resume attached yet
                                            </span>
                                        )}
                                    </div>

                                    <div className="company-card-footer">
                                        <span className="company-view-link">
                                            View Details →
                                        </span>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}
            </section>

            {/* RESUME LIBRARY SECTION */}
            <section className="resumes-section">
                <div className="resumes-section-top">
                    <div>
                        <h2>Your Resume Library</h2>
                        <p>
                            Upload multiple tailored versions and reuse them across job
                            applications.
                        </p>
                    </div>
                </div>

                {resumes.length === 0 ? (
                    <div className="resumes-empty-card">
                        <h3>No resumes uploaded yet</h3>
                        <p>
                            Upload your first PDF, DOC, or DOCX resume so you can attach it when
                            creating or editing applications.
                        </p>
                        <button
                            type="button"
                            className="resume-btn-primary"
                            onClick={() => setShowUploadModal(true)}
                        >
                            + Upload Resume
                        </button>
                    </div>
                ) : (
                    <div className="resume-library-grid">
                        {resumes.map((resume) => (
                            <div
                                key={resume._id || resume.id}
                                className="resume-library-card"
                            >
                                <div className="resume-card-header">
                                    <span
                                        className={`file-type-badge ${resume.fileType}`}
                                    >
                                        {resume.fileType}
                                    </span>

                                    <div className="resume-card-title">
                                        <h3>{resume.name}</h3>
                                        <p className="resume-card-filename">
                                            {resume.originalFileName}
                                        </p>
                                    </div>
                                </div>

                                {resume.description && (
                                    <p className="resume-card-description">
                                        {resume.description}
                                    </p>
                                )}

                                <div className="resume-card-meta">
                                    <span className="resume-meta-tag">
                                        {formatFileSize(resume.fileSize)}
                                    </span>
                                    <span className="resume-meta-tag">
                                        Uploaded {formatShortDate(resume.createdAt)}
                                    </span>
                                    {resume.category && (
                                        <span className="resume-meta-tag category">
                                            {resume.category}
                                        </span>
                                    )}
                                    <span className="resume-meta-tag usage">
                                        {resume.applicationCount || 0}{" "}
                                        {resume.applicationCount === 1
                                            ? "application"
                                            : "applications"}
                                    </span>
                                </div>

                                <div className="resume-card-actions">
                                    <button
                                        type="button"
                                        className="resume-btn-ghost"
                                        onClick={() => handleViewResume(resume)}
                                    >
                                        {resume.fileType === "pdf" ? "View" : "Open"}
                                    </button>
                                    <button
                                        type="button"
                                        className="resume-btn-ghost"
                                        onClick={() => handleDownloadResume(resume)}
                                    >
                                        Download
                                    </button>
                                    <button
                                        type="button"
                                        className="resume-btn-danger"
                                        onClick={() => setDeleteTarget(resume)}
                                    >
                                        Delete
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </section>

            {/* UPLOAD MODAL */}
            {showUploadModal && (
                <ResumeUploadModal
                    onClose={() => setShowUploadModal(false)}
                    onUploaded={handleResumeUploaded}
                />
            )}

            {/* DELETE CONFIRMATION MODAL */}
            {deleteTarget && (
                <div
                    className="resume-modal-overlay"
                    onClick={deleting ? undefined : () => setDeleteTarget(null)}
                >
                    <div
                        className="resume-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="delete-resume-title"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="resume-modal-header">
                            <div>
                                <h2 id="delete-resume-title">Delete Resume</h2>
                                <p>
                                    Are you sure you want to delete{" "}
                                    <strong>{deleteTarget.name}</strong>?
                                </p>
                            </div>
                            <button
                                type="button"
                                className="resume-modal-close"
                                onClick={() => setDeleteTarget(null)}
                                disabled={deleting}
                                aria-label="Close delete dialog"
                            >
                                ×
                            </button>
                        </div>

                        {(deleteTarget.applicationCount || 0) > 0 ? (
                            <div className="resume-form-error" role="alert">
                                This resume is currently associated with{" "}
                                <strong>{deleteTarget.applicationCount}</strong>{" "}
                                {deleteTarget.applicationCount === 1
                                    ? "application"
                                    : "applications"}
                                . Deleting it will permanently remove the file and set those
                                applications to &ldquo;No resume attached.&rdquo;
                            </div>
                        ) : (
                            <p style={{ fontSize: "13px", color: "#52668c", margin: 0 }}>
                                This file ({deleteTarget.originalFileName}) will be permanently
                                deleted from storage.
                            </p>
                        )}

                        <div className="resume-modal-actions">
                            <button
                                type="button"
                                className="resume-btn-secondary"
                                onClick={() => setDeleteTarget(null)}
                                disabled={deleting}
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                className="resume-btn-danger-solid"
                                onClick={handleConfirmDelete}
                                disabled={deleting}
                            >
                                {deleting
                                    ? "Deleting..."
                                    : (deleteTarget.applicationCount || 0) > 0
                                    ? "Detach & Delete Resume"
                                    : "Delete Resume"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default Resumes;
