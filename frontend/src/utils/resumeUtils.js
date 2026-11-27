import api from "../services/api";

export const MAX_RESUME_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_EXTENSIONS = [".pdf", ".doc", ".docx"];

export function formatFileSize(bytes) {
    if (!Number.isFinite(bytes) || bytes <= 0) return "—";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function validateResumeFile(file) {
    if (!file) {
        return "Please choose a resume file (PDF, DOC, or DOCX).";
    }

    const fileName = String(file.name || "").toLowerCase();
    const hasValidExt = ALLOWED_EXTENSIONS.some((ext) => fileName.endsWith(ext));
    if (!hasValidExt) {
        return "Unsupported file format. Please upload a PDF, DOC, or DOCX file.";
    }

    if (file.size > MAX_RESUME_SIZE_BYTES) {
        return "File size exceeds 5 MB. Please upload a smaller file.";
    }

    return "";
}

export function getResumeFileStem(fileName) {
    return String(fileName || "")
        .replace(/\.[^/.]+$/, "")
        .trim();
}

export async function downloadResumeFile(resume) {
    const resumeId = resume?._id || resume?.id;
    if (!resumeId) {
        throw new Error("Resume reference is missing.");
    }

    const response = await api.get(`/resumes/${resumeId}/download`, {
        responseType: "blob"
    });

    const blobUrl = URL.createObjectURL(response.data);
    const link = document.createElement("a");
    link.href = blobUrl;
    link.download =
        resume.originalFileName || `${resume.name || "resume"}.${resume.fileType || "pdf"}`;
    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
}

export async function viewResumeFile(resume) {
    const resumeId = resume?._id || resume?.id;
    if (!resumeId) {
        throw new Error("Resume reference is missing.");
    }

    if (String(resume.fileType || "").toLowerCase() !== "pdf") {
        await downloadResumeFile(resume);
        return;
    }

    const response = await api.get(`/resumes/${resumeId}/download?inline=true`, {
        responseType: "blob"
    });

    const blob = new Blob([response.data], { type: "application/pdf" });
    const blobUrl = URL.createObjectURL(blob);
    window.open(blobUrl, "_blank", "noopener,noreferrer");

    setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
}

const COMPANY_COLORS = [
    "#3B82F6",
    "#8B5CF6",
    "#14B8A6",
    "#EC4899",
    "#F59E0B",
    "#6366F1"
];

export function getCompanyAvatarColor(companyName) {
    const text = String(companyName || "").trim();
    if (!text) return COMPANY_COLORS[0];
    let sum = 0;
    for (let i = 0; i < text.length; i += 1) {
        sum += text.charCodeAt(i);
    }
    return COMPANY_COLORS[sum % COMPANY_COLORS.length];
}

export function getCompanyInitials(companyName) {
    const words = String(companyName || "")
        .trim()
        .split(/\s+/)
        .filter(Boolean);
    if (words.length === 0) return "?";
    if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
    return (words[0][0] + words[1][0]).toUpperCase();
}
