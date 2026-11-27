import { useState } from "react";
import api from "../services/api";
import {
    formatFileSize,
    getResumeFileStem,
    validateResumeFile
} from "../utils/resumeUtils";
import "./ResumeSelectorField.css";

function ResumeSelectorField({
    id = "application-resume-select",
    value,
    onChange,
    resumes = [],
    loadingResumes = false,
    onResumeUploaded,
    disabled = false
}) {
    const [showUploader, setShowUploader] = useState(false);
    const [file, setFile] = useState(null);
    const [resumeName, setResumeName] = useState("");
    const [category, setCategory] = useState("");
    const [uploading, setUploading] = useState(false);
    const [uploadError, setUploadError] = useState("");

    const handleFileSelect = (event) => {
        const selected = event.target.files?.[0];
        if (!selected) return;

        const fileErr = validateResumeFile(selected);
        if (fileErr) {
            setUploadError(fileErr);
            setFile(null);
            event.target.value = "";
            return;
        }

        setUploadError("");
        setFile(selected);
        if (!resumeName.trim()) {
            setResumeName(getResumeFileStem(selected.name));
        }
    };

    const handleQuickUpload = async () => {
        setUploadError("");

        const fileErr = validateResumeFile(file);
        if (fileErr) {
            setUploadError(fileErr);
            return;
        }

        const trimmedName = resumeName.trim();
        if (trimmedName.length < 2 || trimmedName.length > 120) {
            setUploadError("Resume name must be between 2 and 120 characters.");
            return;
        }

        try {
            setUploading(true);
            const payload = new FormData();
            payload.append("file", file);
            payload.append("name", trimmedName);
            payload.append("category", category.trim());

            const response = await api.post("/resumes", payload, {
                headers: { "Content-Type": "multipart/form-data" }
            });

            const created = response.data.resume;
            if (onResumeUploaded) {
                onResumeUploaded(created);
            }
            onChange(created._id || created.id);

            setFile(null);
            setResumeName("");
            setCategory("");
            setShowUploader(false);
        } catch (err) {
            setUploadError(
                err.response?.data?.message ||
                    "Unable to upload resume. Please try again."
            );
        } finally {
            setUploading(false);
        }
    };

    return (
        <div className="resume-selector-field">
            <div className="resume-selector-header">
                <label htmlFor={id}>Resume Submitted</label>
                <button
                    type="button"
                    className="resume-inline-toggle"
                    onClick={() => {
                        setShowUploader((prev) => !prev);
                        setUploadError("");
                    }}
                    disabled={disabled || uploading}
                >
                    {showUploader ? "Cancel Upload" : "+ Upload New Resume"}
                </button>
            </div>

            <select
                id={id}
                name="resumeId"
                value={value || ""}
                onChange={(event) => onChange(event.target.value)}
                disabled={disabled || loadingResumes || uploading}
            >
                <option value="">No resume attached</option>
                {resumes.map((resume) => {
                    const resumeId = resume._id || resume.id;
                    return (
                        <option key={resumeId} value={resumeId}>
                            {resume.name} ({resume.originalFileName})
                        </option>
                    );
                })}
            </select>

            {loadingResumes && (
                <span className="resume-selector-hint">
                    Loading your uploaded resumes...
                </span>
            )}

            {!loadingResumes && resumes.length === 0 && !showUploader && (
                <span className="resume-selector-hint">
                    No resumes uploaded yet. Click &ldquo;+ Upload New Resume&rdquo; to add one.
                </span>
            )}

            {showUploader && (
                <div className="inline-resume-uploader">
                    <div className="inline-uploader-grid">
                        <div className="inline-uploader-item">
                            <label htmlFor={`${id}-file`}>File (PDF, DOC, DOCX, max 5 MB)</label>
                            <input
                                id={`${id}-file`}
                                type="file"
                                accept=".pdf,.doc,.docx"
                                onChange={handleFileSelect}
                                disabled={uploading}
                            />
                            {file && (
                                <small className="inline-file-meta">
                                    Selected: {file.name} ({formatFileSize(file.size)})
                                </small>
                            )}
                        </div>

                        <div className="inline-uploader-item">
                            <label htmlFor={`${id}-name`}>Resume Name *</label>
                            <input
                                id={`${id}-name`}
                                type="text"
                                placeholder="e.g. Google_SDE_Resume"
                                value={resumeName}
                                onChange={(e) => setResumeName(e.target.value)}
                                maxLength={120}
                                disabled={uploading}
                            />
                        </div>

                        <div className="inline-uploader-item">
                            <label htmlFor={`${id}-category`}>Category (Optional)</label>
                            <input
                                id={`${id}-category`}
                                type="text"
                                placeholder="e.g. SDE, Frontend"
                                value={category}
                                onChange={(e) => setCategory(e.target.value)}
                                maxLength={60}
                                disabled={uploading}
                            />
                        </div>
                    </div>

                    {uploadError && (
                        <p className="inline-upload-error" role="alert">
                            {uploadError}
                        </p>
                    )}

                    <div className="inline-uploader-actions">
                        <button
                            type="button"
                            className="inline-upload-submit"
                            onClick={handleQuickUpload}
                            disabled={uploading}
                        >
                            {uploading ? "Uploading..." : "Upload & Select Resume"}
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}

export default ResumeSelectorField;
