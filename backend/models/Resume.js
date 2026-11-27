const mongoose = require("mongoose");

const resumeSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },

    name: {
      type: String,
      required: [true, "Resume name is required"],
      trim: true,
      minlength: [2, "Resume name must be at least 2 characters"],
      maxlength: [120, "Resume name cannot exceed 120 characters"]
    },

    originalFileName: {
      type: String,
      required: true,
      trim: true
    },

    storagePath: {
      type: String,
      required: true
    },

    fileSize: {
      type: Number,
      required: true
    },

    fileType: {
      type: String,
      required: true,
      enum: ["pdf", "doc", "docx"]
    },

    mimeType: {
      type: String,
      required: true
    },

    description: {
      type: String,
      trim: true,
      maxlength: [300, "Description cannot exceed 300 characters"],
      default: ""
    },

    category: {
      type: String,
      trim: true,
      maxlength: [60, "Category cannot exceed 60 characters"],
      default: ""
    }
  },
  {
    timestamps: true
  }
);

const Resume = mongoose.model("Resume", resumeSchema);

module.exports = Resume;
