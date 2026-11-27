const mongoose = require("mongoose");
const Application = require("../models/Application");
const Resume = require("../models/Resume");
const AppError = require("../utils/AppError");

const RESUME_POPULATE_FIELDS =
    "name originalFileName fileType fileSize description category createdAt";

const resolveAuthorizedResumeId = async (body, userId) => {
    const hasResumeField =
        Object.prototype.hasOwnProperty.call(body, "resume") ||
        Object.prototype.hasOwnProperty.call(body, "resumeId");

    if (!hasResumeField) {
        return { specified: false, value: undefined };
    }

    const candidate = body.resumeId !== undefined ? body.resumeId : body.resume;

    if (candidate === null || candidate === "" || candidate === undefined) {
        return { specified: true, value: null };
    }

    const candidateId =
        typeof candidate === "object" && candidate._id ? candidate._id : candidate;

    if (!mongoose.isValidObjectId(candidateId)) {
        throw new AppError("Invalid resume ID", 400);
    }

    const ownedResume = await Resume.findOne({
        _id: candidateId,
        user: userId
    });

    if (!ownedResume) {
        throw new AppError("Selected resume not found", 404);
    }

    return { specified: true, value: ownedResume._id };
};

const createApplication = async (req, res, next) => {
    try {
        const payload = { ...req.body };
        delete payload.user;
        delete payload.resumeId;

        const resumeResolution = await resolveAuthorizedResumeId(
            req.body,
            req.user.id
        );
        payload.resume = resumeResolution.specified ? resumeResolution.value : null;

        const application = await Application.create({
            ...payload,
            user: req.user.id
        });

        await application.populate("resume", RESUME_POPULATE_FIELDS);

        res.status(201).json(application);

    } catch (error) {
        next(error);
    }
};

const getApplications = async (req, res, next) => {
    try {
        const applications = await Application.find({
            user: req.user.id
        }).populate("resume", RESUME_POPULATE_FIELDS);

        res.status(200).json({
            applications: applications
        });

    } catch (error) {
        next(error);
    }
};

const updateApplication = async (req, res, next) => {
    try {
        const payload = { ...req.body };
        delete payload.user;
        delete payload.resumeId;

        const resumeResolution = await resolveAuthorizedResumeId(
            req.body,
            req.user.id
        );
        if (resumeResolution.specified) {
            payload.resume = resumeResolution.value;
        }

        const application = await Application.findOneAndUpdate(
            {
                _id: req.params.id,
                user: req.user.id
            },
            payload,
            {
                returnDocument: "after",
                runValidators: true
            }
        ).populate("resume", RESUME_POPULATE_FIELDS);

        if (!application) {
            return next(new AppError("Application not found", 404));
        }

        res.status(200).json({
            message: "Application updated successfully!",
            application: application
        });

    } catch (error) {
        next(error);
    }
};

const deleteApplication = async (req, res, next) => {
    try {
        const application = await Application.findOneAndDelete({
            _id: req.params.id,
            user: req.user.id
        });

        if (!application) {
            return next(new AppError("Application not found", 404));
        }

        res.status(200).json({
            message: "Application deleted successfully!"
        });

    } catch (error) {
        next(error);
    }
};

module.exports = {
    createApplication,
    getApplications,
    updateApplication,
    deleteApplication
};
