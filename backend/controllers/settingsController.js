const bcrypt = require("bcrypt");
const User = require("../models/user");
const AppError = require("../utils/AppError");

const ALLOWED_REMINDER_TIMINGS = new Set([
  "same_day",
  "1_day_before",
  "2_days_before",
  "3_days_before"
]);

const DEFAULT_NOTIFICATION_PREFERENCES = {
  enabled: true,
  interviewReminders: true,
  deadlineReminders: true,
  expectedResponseReminders: true,
  upcomingApplicationReminders: true,
  reminderTiming: "1_day_before"
};

const formatProfile = (user) => ({
  id: user._id,
  name: user.name || "",
  email: user.email || "",
  avatar: user.avatar || "",
  phone: user.phone || "",
  college: user.college || "",
  degree: user.degree || "",
  branch: user.branch || "",
  graduationYear: user.graduationYear ?? ""
});

const formatPreferences = (prefs) => ({
  enabled: prefs?.enabled ?? DEFAULT_NOTIFICATION_PREFERENCES.enabled,
  interviewReminders:
    prefs?.interviewReminders ?? DEFAULT_NOTIFICATION_PREFERENCES.interviewReminders,
  deadlineReminders:
    prefs?.deadlineReminders ?? DEFAULT_NOTIFICATION_PREFERENCES.deadlineReminders,
  expectedResponseReminders:
    prefs?.expectedResponseReminders ??
    DEFAULT_NOTIFICATION_PREFERENCES.expectedResponseReminders,
  upcomingApplicationReminders:
    prefs?.upcomingApplicationReminders ??
    DEFAULT_NOTIFICATION_PREFERENCES.upcomingApplicationReminders,
  reminderTiming: ALLOWED_REMINDER_TIMINGS.has(prefs?.reminderTiming)
    ? prefs.reminderTiming
    : DEFAULT_NOTIFICATION_PREFERENCES.reminderTiming
});

const isValidAvatar = (value) => {
  if (value === "") return true;
  if (typeof value !== "string") return false;

  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(value)) {
    return value.length <= 1_500_000;
  }

  try {
    const parsed = new URL(value);
    return (
      (parsed.protocol === "http:" || parsed.protocol === "https:") &&
      value.length <= 500
    );
  } catch {
    return false;
  }
};

const validateStrongPassword = (password) => {
  if (typeof password !== "string" || password.length < 8) {
    return "New password must be at least 8 characters long";
  }
  if (!/[A-Z]/.test(password)) {
    return "New password must include at least one uppercase letter";
  }
  if (!/[a-z]/.test(password)) {
    return "New password must include at least one lowercase letter";
  }
  if (!/[0-9]/.test(password)) {
    return "New password must include at least one number";
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    return "New password must include at least one special character";
  }
  return null;
};

const getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select("-password");

    if (!user) {
      return next(new AppError("User not found", 404));
    }

    res.status(200).json({
      success: true,
      profile: formatProfile(user)
    });
  } catch (error) {
    next(error);
  }
};

const updateProfile = async (req, res, next) => {
  try {
    const { name, avatar, phone, college, degree, branch, graduationYear } = req.body;

    if (typeof name !== "string" || name.trim().length < 2 || name.trim().length > 80) {
      return next(new AppError("Full name must be between 2 and 80 characters", 400));
    }

    const sanitizedPhone = typeof phone === "string" ? phone.trim() : "";
    if (sanitizedPhone) {
      const digitsOnly = sanitizedPhone.replace(/\D/g, "");
      if (!/^[+\d\s()-]{7,20}$/.test(sanitizedPhone) || digitsOnly.length < 7) {
        return next(new AppError("Please enter a valid phone number", 400));
      }
    }

    const sanitizedCollege = typeof college === "string" ? college.trim() : "";
    if (sanitizedCollege.length > 120) {
      return next(new AppError("College/University name cannot exceed 120 characters", 400));
    }

    const sanitizedDegree = typeof degree === "string" ? degree.trim() : "";
    if (sanitizedDegree.length > 80) {
      return next(new AppError("Degree cannot exceed 80 characters", 400));
    }

    const sanitizedBranch = typeof branch === "string" ? branch.trim() : "";
    if (sanitizedBranch.length > 100) {
      return next(new AppError("Branch/Specialization cannot exceed 100 characters", 400));
    }

    let parsedGraduationYear = null;
    if (
      graduationYear !== undefined &&
      graduationYear !== null &&
      String(graduationYear).trim() !== ""
    ) {
      const numericYear = Number(graduationYear);
      if (!Number.isInteger(numericYear) || numericYear < 1980 || numericYear > 2040) {
        return next(new AppError("Graduation year must be a valid year between 1980 and 2040", 400));
      }
      parsedGraduationYear = numericYear;
    }

    const sanitizedAvatar = typeof avatar === "string" ? avatar.trim() : "";
    if (!isValidAvatar(sanitizedAvatar)) {
      return next(
        new AppError(
          "Avatar must be a valid image URL or an uploaded PNG, JPEG, WebP, or GIF image",
          400
        )
      );
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.user.id,
      {
        name: name.trim(),
        avatar: sanitizedAvatar,
        phone: sanitizedPhone,
        college: sanitizedCollege,
        degree: sanitizedDegree,
        branch: sanitizedBranch,
        graduationYear: parsedGraduationYear
      },
      {
        returnDocument: "after",
        runValidators: true
      }
    ).select("-password");

    if (!updatedUser) {
      return next(new AppError("User not found", 404));
    }

    res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      profile: formatProfile(updatedUser)
    });
  } catch (error) {
    next(error);
  }
};

const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;

    if (!currentPassword || !newPassword || !confirmPassword) {
      return next(
        new AppError("Current password, new password, and confirm password are required", 400)
      );
    }

    if (newPassword !== confirmPassword) {
      return next(new AppError("New password and confirm password do not match", 400));
    }

    const strengthError = validateStrongPassword(newPassword);
    if (strengthError) {
      return next(new AppError(strengthError, 400));
    }

    if (currentPassword === newPassword) {
      return next(
        new AppError("New password must be different from your current password", 400)
      );
    }

    const user = await User.findById(req.user.id);
    if (!user) {
      return next(new AppError("User not found", 404));
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return next(new AppError("Current password is incorrect", 400));
    }

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();

    res.status(200).json({
      success: true,
      message: "Password changed successfully"
    });
  } catch (error) {
    next(error);
  }
};

const getNotificationPreferences = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select("notificationPreferences");

    if (!user) {
      return next(new AppError("User not found", 404));
    }

    res.status(200).json({
      success: true,
      preferences: formatPreferences(user.notificationPreferences)
    });
  } catch (error) {
    next(error);
  }
};

const updateNotificationPreferences = async (req, res, next) => {
  try {
    const {
      enabled,
      interviewReminders,
      deadlineReminders,
      expectedResponseReminders,
      upcomingApplicationReminders,
      reminderTiming
    } = req.body;

    const booleanFields = {
      enabled,
      interviewReminders,
      deadlineReminders,
      expectedResponseReminders,
      upcomingApplicationReminders
    };

    for (const [field, value] of Object.entries(booleanFields)) {
      if (typeof value !== "boolean") {
        return next(new AppError(`Invalid value for ${field}`, 400));
      }
    }

    if (!ALLOWED_REMINDER_TIMINGS.has(reminderTiming)) {
      return next(new AppError("Please select a valid reminder timing option", 400));
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.user.id,
      {
        notificationPreferences: {
          enabled,
          interviewReminders,
          deadlineReminders,
          expectedResponseReminders,
          upcomingApplicationReminders,
          reminderTiming
        }
      },
      {
        returnDocument: "after",
        runValidators: true
      }
    ).select("notificationPreferences");

    if (!updatedUser) {
      return next(new AppError("User not found", 404));
    }

    res.status(200).json({
      success: true,
      message: "Notification preferences saved successfully",
      preferences: formatPreferences(updatedUser.notificationPreferences)
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProfile,
  updateProfile,
  changePassword,
  getNotificationPreferences,
  updateNotificationPreferences
};
