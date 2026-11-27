import { useState } from "react";
import api from "../services/api";
import {
    formatFileSize,
    getResumeFileStem,
    validateResumeFile
} from "../utils/resumeUtils";

function ResumeUploadModal({ onClose, onUploaded }) {
    const [name, setName] = useState("");
    const [category, setCategory] = useState("");
    const [description, setDescription] = useState("");
    const [file, setFile] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState("");

    const handleFileChange = (event) => {
        const selected = event.target.files?.[0];
        if (!selected) return;

        const fileErr = validateResumeFile(selected);
        if (fileErr) {
            setError(fileErr);
            setFile(null);
            event.target.value = "";
            return;
        }

        setError("");
        setFile(selected);
        if (!name.trim()) {
            setName(getResumeFileStem(selected.name));
        }
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError("");

        const fileErr = validateResumeFile(file);
        if (fileErr) {
            setError(fileErr);
            return;
        }

        const trimmedName = name.trim();
        if (trimmedName.length < 2 || trimmedName.length > 120) {
            setError("Resume name must be between 2 and 120 characters.");
            return;
        }

        try {
            setUploading(true);
            const payload = new FormData();
            payload.append("file", file);
            payload.append("name", trimmedName);
            payload.append("category", category.trim());
            payload.append("description", description.trim());

            const response = await api.post("/resumes", payload, {
                headers: { "Content-Type": "multipart/form-data" }
            });

            if (onUploaded) {
                await onUploaded(response.data.resume);
            }
            onClose();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                    "Unable to upload resume. Please try again."
            );
        } finally {
            setUploading(false);
        }
    };

    return (
        <div
            className="resume-modal-overlay"
            onClick={uploading ? undefined : onClose}
        >
            <div
                className="resume-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="upload-resume-title"
                onClick={(event) => event.stopPropagation()}
            >
                <div className="resume-modal-header">
                    <div>
                        <h2 id="upload-resume-title">Upload New Resume</h2>
                        <p>
                            Add a resume version (PDF, DOC, or DOCX up to 5 MB) to attach to
                            applications.
                        </p>
                    </div>
                    <button
                        type="button"
                        className="resume-modal-close"
                        onClick={onClose}
                        disabled={uploading}
                        aria-label="Close upload modal"
                    >
                        ×
                    </button>
                </div>

                <form onSubmit={handleSubmit} noValidate>
                    <div className="resume-upload-form">
                        <div className="resume-form-field">
                            <label htmlFor="resume-file-input">Resume File *</label>
                            <label className="resume-dropzone" htmlFor="resume-file-input">
                                <input
                                    id="resume-file-input"
                                    type="file"
                                    accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                                    onChange={handleFileChange}
                                    disabled={uploading}
                                />
                                {file ? (
                                    <div className="dropzone-selected">
                                        <strong>{file.name}</strong>
                                        <span>{formatFileSize(file.size)}</span>
                                    </div>
                                ) : (
                                    <div className="dropzone-placeholder">
                                        <strong>Click to choose a file</strong>
                                        <span>PDF, DOC, or DOCX (max 5 MB)</span>
                                    </div>
                                )}
                            </label>
                        </div>

                        <div className="resume-form-grid">
                            <div className="resume-form-field">
                                <label htmlFor="resume-name-input">Resume Name *</label>
                                <input
                                    id="resume-name-input"
                                    type="text"
                                    placeholder="e.g. Google_SDE_Resume"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    maxLength={120}
                                    required
                                    disabled={uploading}
                                />
                            </div>

                            <div className="resume-form-field">
                                <label htmlFor="resume-category-input">
                                    Category (Optional)
                                </label>
                                <input
                                    id="resume-category-input"
                                    type="text"
                                    placeholder="e.g. SDE, Frontend, Data"
                                    value={category}
                                    onChange={(e) => setCategory(e.target.value)}
                                    maxLength={60}
                                    disabled={uploading}
                                />
                            </div>
                        </div>

                        <div className="resume-form-field">
                            <label htmlFor="resume-description-input">
                                Description (Optional)
                            </label>
                            <textarea
                                id="resume-description-input"
                                rows={3}
                                placeholder="Short note about what makes this version tailored..."
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                maxLength={300}
                                disabled={uploading}
                            />
                        </div>

                        {error && (
                            <div className="resume-form-error" role="alert">
                                {error}
                            </div>
                        )}
                    </div>

                    <div className="resume-modal-actions">
                        <button
                            type="button"
                            className="resume-btn-secondary"
                            onClick={onClose}
                            disabled={uploading}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="resume-btn-primary"
                            disabled={uploading}
                        >
                            {uploading ? "Uploading..." : "Upload Resume"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default ResumeUploadModal;
