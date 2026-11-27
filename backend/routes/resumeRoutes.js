const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");
const { uploadResumeFile } = require("../middleware/resumeUpload");
const {
  uploadResume,
  getResumes,
  getCompanyResumeSummary,
  getCompanyDetails,
  getResumeById,
  downloadResume,
  deleteResume
} = require("../controllers/resumeController");

router.post("/", protect, uploadResumeFile, uploadResume);
router.get("/", protect, getResumes);

router.get("/companies", protect, getCompanyResumeSummary);
router.get("/companies/:companyName", protect, getCompanyDetails);

router.get("/:id/download", protect, downloadResume);
router.get("/:id", protect, getResumeById);
router.delete("/:id", protect, deleteResume);

module.exports = router;
