const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const Resume = require("../models/Resume");
const Application = require("../models/Application");
const AppError = require("../utils/AppError");
const { BASE_UPLOAD_DIR } = require("../middleware/resumeUpload");

const RESUME_MIME_BY_TYPE = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
};

const formatResume = (resume, applicationCount = 0) => ({
  _id: resume._id,
  id: resume._id,
  name: resume.name,
  originalFileName: resume.originalFileName,
  fileSize: resume.fileSize,
  fileType: resume.fileType,
  mimeType: resume.mimeType,
  description: resume.description || "",
  category: resume.category || "",
  applicationCount,
  createdAt: resume.createdAt,
  updatedAt: resume.updatedAt
});

const safeUnlink = async (filePath) => {
  if (!filePath) return;
  try {
    await fs.promises.unlink(filePath);
  } catch (err) {
    if (err.code !== "ENOENT") {
      console.error("Failed to remove file from storage:", err);
    }
  }
};

const resolveSafeStoragePath = (storagePath) => {
  const baseWithSep = BASE_UPLOAD_DIR.endsWith(path.sep)
    ? BASE_UPLOAD_DIR
    : `${BASE_UPLOAD_DIR}${path.sep}`;
  const resolved = path.resolve(BASE_UPLOAD_DIR, storagePath || "");
  if (!resolved.startsWith(baseWithSep)) {
    return null;
  }
  return resolved;
};

const uploadResume = async (req, res, next) => {
  const uploadedFilePath = req.file?.path;

  try {
    if (!req.file) {
      return next(
        new AppError("Please select a resume file to upload (PDF, DOC, or DOCX)", 400)
      );
    }

    const ext = path
      .extname(req.file.originalname || "")
      .toLowerCase()
      .replace(".", "");

    if (!["pdf", "doc", "docx"].includes(ext)) {
      await safeUnlink(uploadedFilePath);
      return next(new AppError("Only PDF, DOC, and DOCX files are supported", 400));
    }

    const rawName = typeof req.body.name === "string" ? req.body.name.trim() : "";
    const fallbackStem = path
      .basename(req.file.originalname, path.extname(req.file.originalname))
      .trim();
    const resumeName = rawName || fallbackStem;

    if (resumeName.length < 2 || resumeName.length > 120) {
      await safeUnlink(uploadedFilePath);
      return next(
        new AppError("Resume name must be between 2 and 120 characters", 400)
      );
    }

    const description =
      typeof req.body.description === "string" ? req.body.description.trim() : "";
    if (description.length > 300) {
      await safeUnlink(uploadedFilePath);
      return next(
        new AppError("Description cannot exceed 300 characters", 400)
      );
    }

    const category =
      typeof req.body.category === "string" ? req.body.category.trim() : "";
    if (category.length > 60) {
      await safeUnlink(uploadedFilePath);
      return next(new AppError("Category cannot exceed 60 characters", 400));
    }

    const relativeStoragePath = path
      .relative(BASE_UPLOAD_DIR, req.file.path)
      .replace(/\\/g, "/");

    const mimeType = RESUME_MIME_BY_TYPE[ext] || req.file.mimetype;

    const resume = await Resume.create({
      user: req.user.id,
      name: resumeName,
      originalFileName: path.basename(req.file.originalname),
      storagePath: relativeStoragePath,
      fileSize: req.file.size,
      fileType: ext,
      mimeType,
      description,
      category
    });

    res.status(201).json({
      success: true,
      message: "Resume uploaded successfully",
      resume: formatResume(resume, 0)
    });
  } catch (error) {
    await safeUnlink(uploadedFilePath);
    next(error);
  }
};

const getResumes = async (req, res, next) => {
  try {
    const resumes = await Resume.find({ user: req.user.id }).sort({
      createdAt: -1
    });

    const usageCounts = await Application.aggregate([
      {
        $match: {
          user: new mongoose.Types.ObjectId(req.user.id),
          resume: { $ne: null }
        }
      },
      {
        $group: {
          _id: "$resume",
          count: { $sum: 1 }
        }
      }
    ]);

    const countMap = new Map(
      usageCounts.map((entry) => [String(entry._id), entry.count])
    );

    res.status(200).json({
      success: true,
      resumes: resumes.map((resume) =>
        formatResume(resume, countMap.get(String(resume._id)) || 0)
      )
    });
  } catch (error) {
    next(error);
  }
};

const getCompanyResumeSummary = async (req, res, next) => {
  try {
    const applications = await Application.find({ user: req.user.id })
      .populate(
        "resume",
        "name originalFileName fileType fileSize description category createdAt"
      )
      .sort({ applicationDate: -1 });

    const companyMap = new Map();

    for (const app of applications) {
      const displayCompany = String(app.companyName || "").trim();
      if (!displayCompany) continue;

      const key = displayCompany.toLowerCase();
      if (!companyMap.has(key)) {
        companyMap.set(key, {
          companyName: displayCompany,
          applicationCount: 0,
          attachedApplicationsCount: 0,
          latestApplicationDate: app.applicationDate,
          resumeMap: new Map(),
          rolesPreview: []
        });
      }

      const bucket = companyMap.get(key);
      bucket.applicationCount += 1;

      if (
        app.applicationDate &&
        (!bucket.latestApplicationDate ||
          new Date(app.applicationDate) > new Date(bucket.latestApplicationDate))
      ) {
        bucket.latestApplicationDate = app.applicationDate;
      }

      if (bucket.rolesPreview.length < 3 && app.role) {
        bucket.rolesPreview.push(app.role);
      }

      if (app.resume) {
        bucket.attachedApplicationsCount += 1;
        const resumeId = String(app.resume._id);
        if (!bucket.resumeMap.has(resumeId)) {
          bucket.resumeMap.set(resumeId, {
            _id: app.resume._id,
            id: app.resume._id,
            name: app.resume.name,
            originalFileName: app.resume.originalFileName,
            fileType: app.resume.fileType
          });
        }
      }
    }

    const companies = Array.from(companyMap.values())
      .map((entry) => ({
        companyName: entry.companyName,
        applicationCount: entry.applicationCount,
        resumeCount: entry.resumeMap.size,
        attachedApplicationsCount: entry.attachedApplicationsCount,
        latestApplicationDate: entry.latestApplicationDate,
        rolesPreview: entry.rolesPreview,
        resumes: Array.from(entry.resumeMap.values())
      }))
      .sort((a, b) => {
        const dateDiff =
          new Date(b.latestApplicationDate || 0) -
          new Date(a.latestApplicationDate || 0);
        if (dateDiff !== 0) return dateDiff;
        return a.companyName.localeCompare(b.companyName);
      });

    res.status(200).json({
      success: true,
      companies
    });
  } catch (error) {
    next(error);
  }
};

const getCompanyDetails = async (req, res, next) => {
  try {
    const rawCompany = decodeURIComponent(req.params.companyName || "").trim();
    if (!rawCompany) {
      return next(new AppError("Company name is required", 400));
    }

    const targetKey = rawCompany.toLowerCase();

    const allApplications = await Application.find({ user: req.user.id })
      .populate(
        "resume",
        "name originalFileName fileType fileSize description category createdAt"
      )
      .sort({ applicationDate: -1 });

    const matchedApplications = allApplications.filter(
      (app) => String(app.companyName || "").trim().toLowerCase() === targetKey
    );

    const displayCompanyName =
      matchedApplications[0]?.companyName?.trim() || rawCompany;

    res.status(200).json({
      success: true,
      companyName: displayCompanyName,
      applications: matchedApplications
    });
  } catch (error) {
    next(error);
  }
};

const getResumeById = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return next(new AppError("Invalid Resume ID", 400));
    }

    const resume = await Resume.findOne({
      _id: req.params.id,
      user: req.user.id
    });

    if (!resume) {
      return next(new AppError("Resume not found", 404));
    }

    const applications = await Application.find({
      user: req.user.id,
      resume: resume._id
    })
      .select("companyName role status applicationDate")
      .sort({ applicationDate: -1 });

    res.status(200).json({
      success: true,
      resume: formatResume(resume, applications.length),
      applications
    });
  } catch (error) {
    next(error);
  }
};

const downloadResume = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return next(new AppError("Invalid Resume ID", 400));
    }

    const resume = await Resume.findOne({
      _id: req.params.id,
      user: req.user.id
    });

    if (!resume) {
      return next(new AppError("Resume not found", 404));
    }

    const filePath = resolveSafeStoragePath(resume.storagePath);
    if (!filePath || !fs.existsSync(filePath)) {
      return next(new AppError("Resume file could not be found in storage", 404));
    }

    const disposition =
      req.query.inline === "true" && resume.fileType === "pdf"
        ? "inline"
        : "attachment";

    const downloadFileName =
      path.basename(resume.originalFileName || `${resume.name}.${resume.fileType}`);

    res.setHeader(
      "Content-Type",
      resume.mimeType || RESUME_MIME_BY_TYPE[resume.fileType] || "application/octet-stream"
    );
    res.setHeader(
      "Content-Disposition",
      `${disposition}; filename="${downloadFileName.replace(/["\r\n]/g, "")}"; filename*=UTF-8''${encodeURIComponent(downloadFileName)}`
    );

    res.sendFile(filePath, (err) => {
      if (err && !res.headersSent) {
        next(err);
      }
    });
  } catch (error) {
    next(error);
  }
};

const deleteResume = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return next(new AppError("Invalid Resume ID", 400));
    }

    const resume = await Resume.findOne({
      _id: req.params.id,
      user: req.user.id
    });

    if (!resume) {
      return next(new AppError("Resume not found", 404));
    }

    const linkedCount = await Application.countDocuments({
      user: req.user.id,
      resume: resume._id
    });

    if (linkedCount > 0 && req.query.force !== "true") {
      return res.status(409).json({
        success: false,
        message: `This resume is currently attached to ${linkedCount} application${
          linkedCount === 1 ? "" : "s"
        }. Confirm deletion to detach it from ${
          linkedCount === 1 ? "that application" : "those applications"
        }.`,
        linkedApplicationsCount: linkedCount
      });
    }

    if (linkedCount > 0) {
      await Application.updateMany(
        { user: req.user.id, resume: resume._id },
        { $set: { resume: null } }
      );
    }

    await Resume.deleteOne({ _id: resume._id, user: req.user.id });

    const filePath = resolveSafeStoragePath(resume.storagePath);
    await safeUnlink(filePath);

    res.status(200).json({
      success: true,
      message: "Resume deleted successfully",
      detachedCount: linkedCount
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  uploadResume,
  getResumes,
  getCompanyResumeSummary,
  getCompanyDetails,
  getResumeById,
  downloadResume,
  deleteResume
};
