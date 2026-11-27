const mongoose = require("mongoose");

const notificationPreferencesSchema = new mongoose.Schema(
  {
    enabled: {
      type: Boolean,
      default: true
    },
    interviewReminders: {
      type: Boolean,
      default: true
    },
    deadlineReminders: {
      type: Boolean,
      default: true
    },
    expectedResponseReminders: {
      type: Boolean,
      default: true
    },
    upcomingApplicationReminders: {
      type: Boolean,
      default: true
    },
    reminderTiming: {
      type: String,
      enum: ["same_day", "1_day_before", "2_days_before", "3_days_before"],
      default: "1_day_before"
    }
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true
    },

    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true
    },

    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: 6
    },

    avatar: {
      type: String,
      default: ""
    },

    phone: {
      type: String,
      trim: true,
      default: ""
    },

    college: {
      type: String,
      trim: true,
      default: ""
    },

    degree: {
      type: String,
      trim: true,
      default: ""
    },

    branch: {
      type: String,
      trim: true,
      default: ""
    },

    graduationYear: {
      type: Number,
      default: null,
      min: [1980, "Graduation year must be 1980 or later"],
      max: [2040, "Graduation year must be 2040 or earlier"]
    },

    notificationPreferences: {
      type: notificationPreferencesSchema,
      default: () => ({})
    }
  },
  {
    timestamps: true
  }
);

const User = mongoose.model("User", userSchema);

module.exports = User;