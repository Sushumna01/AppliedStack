import { useEffect, useState } from "react";
import api from "../services/api";
import ResumeSelectorField from "./ResumeSelectorField";
import "./ApplicationEditModal.css";

const STATUS_OPTIONS = [
    "Applied",
    "Assessment",
    "Shortlisted",
    "Interview",
    "Selected",
    "Offer",
    "Rejected",
    "Withdrawn"
];

function getFormData(application) {
    return {
        companyName: application.companyName || "",
        role: application.role || "",
        applicationDate: application.applicationDate?.slice(0, 10) || "",
        status: application.status || "Applied",
        deadline: application.deadline?.slice(0, 10) || "",
        interviewDate: application.interviewDate?.slice(0, 10) || "",
        expectedResponseDate:
            application.expectedResponseDate?.slice(0, 10) || "",
        jobLink: application.jobLink || "",
        resumeId:
            application.resume?._id ||
            application.resume?.id ||
            (typeof application.resume === "string" ? application.resume : "") ||
            "",
        notes: application.notes || ""
    };
}

function ApplicationEditModal({ application, onClose, onSaved }) {
    const [formData, setFormData] = useState(() =>
        getFormData(application)
    );
    const [resumes, setResumes] = useState([]);
    const [loadingResumes, setLoadingResumes] = useState(true);

    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        setFormData(getFormData(application));
        setError("");
    }, [application]);

    useEffect(() => {
        let active = true;

        async function loadResumes() {
            try {
                const response = await api.get("/resumes");
                if (!active) return;
                setResumes(response.data.resumes || []);
            } catch (err) {
                console.error("Error fetching resumes:", err);
            } finally {
                if (active) {
                    setLoadingResumes(false);
                }
            }
        }

        loadResumes();

        return () => {
            active = false;
        };
    }, []);

    function handleChange(event) {
        const { name, value } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value
        }));
    }

    async function handleSubmit(event) {
        event.preventDefault();

        try {
            setSaving(true);
            setError("");

            const updatedData = {
                ...formData,
                deadline: formData.deadline || null,
                interviewDate: formData.interviewDate || null,
                expectedResponseDate:
                    formData.expectedResponseDate || null,
                jobLink: formData.jobLink.trim() || "",
                resumeId: formData.resumeId || null,
                notes: formData.notes.trim()
            };

            const applicationId = application._id || application.id;

            await api.put(
                `/applications/${applicationId}`,
                updatedData
            );

            // Tell the parent component to refresh its list.
            await onSaved();

            onClose();

        } catch (err) {
            console.error("Error updating application:", err);

            setError(
                err.response?.data?.message ||
                "Unable to update application. Please try again."
            );
        } finally {
            setSaving(false);
        }
    }

    return (
        <div
            className="edit-modal-overlay"
            onClick={saving ? undefined : onClose}
        >
            <div
                className="edit-application-modal"
                onClick={(event) => event.stopPropagation()}
            >
                <div className="edit-modal-header">
                    <div>
                        <h2>Edit Application</h2>
                        <p>
                            Update your application details for{" "}
                            {application.companyName}.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="edit-modal-close"
                        onClick={onClose}
                        disabled={saving}
                    >
                        ×
                    </button>
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="edit-form-grid">

                        <div className="edit-form-field">
                            <label>Company Name</label>
                            <input
                                type="text"
                                name="companyName"
                                value={formData.companyName}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="edit-form-field">
                            <label>Job Role</label>
                            <input
                                type="text"
                                name="role"
                                value={formData.role}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="edit-form-field">
                            <label>Application Date</label>
                            <input
                                type="date"
                                name="applicationDate"
                                value={formData.applicationDate}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="edit-form-field">
                            <label>Application Status</label>
                            <select
                                name="status"
                                value={formData.status}
                                onChange={handleChange}
                                required
                            >
                                {!STATUS_OPTIONS.includes(formData.status) && (
                                    <option value={formData.status}>
                                        {formData.status}
                                    </option>
                                )}

                                {STATUS_OPTIONS.map((status) => (
                                    <option key={status} value={status}>
                                        {status}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="edit-form-field">
                            <label>Application Deadline</label>
                            <input
                                type="date"
                                name="deadline"
                                value={formData.deadline}
                                onChange={handleChange}
                            />
                        </div>

                        <div className="edit-form-field">
                            <label>Interview Date</label>
                            <input
                                type="date"
                                name="interviewDate"
                                value={formData.interviewDate}
                                onChange={handleChange}
                            />
                        </div>

                        <div className="edit-form-field">
                            <label>Expected Response Date</label>
                            <input
                                type="date"
                                name="expectedResponseDate"
                                value={formData.expectedResponseDate}
                                onChange={handleChange}
                            />
                        </div>

                        <div className="edit-form-field">
                            <label>Job Link</label>
                            <input
                                type="url"
                                name="jobLink"
                                value={formData.jobLink}
                                onChange={handleChange}
                                placeholder="https://..."
                            />
                        </div>

                        <div className="edit-form-field edit-full-width">
                            <ResumeSelectorField
                                id="edit-application-resume-select"
                                value={formData.resumeId}
                                onChange={(resumeId) =>
                                    setFormData((previous) => ({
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

                        <div className="edit-form-field edit-full-width">
                            <label>Notes</label>
                            <textarea
                                name="notes"
                                value={formData.notes}
                                onChange={handleChange}
                                rows={4}
                                maxLength={1000}
                            />
                        </div>

                    </div>

                    {error && (
                        <p className="edit-form-error">{error}</p>
                    )}

                    <div className="edit-modal-actions">
                        <button
                            type="button"
                            className="edit-cancel-button"
                            onClick={onClose}
                            disabled={saving}
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            className="edit-save-button"
                            disabled={saving}
                        >
                            {saving ? "Saving..." : "Save Changes"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default ApplicationEditModal;
