/**
 * Exact application status values supported by backend/models/Application.js.
 */
export const APPLICATION_STATUSES = [
    "Applied",
    "Assessment",
    "Shortlisted",
    "Interview",
    "Selected",
    "Offer",
    "Rejected",
    "Withdrawn"
];

/**
 * Terminal workflow statuses counted toward "Completed" applications.
 * - Selected: candidate selected in placement/hiring workflow
 * - Offer: formal offer received
 * - Rejected: application rejected
 * - Withdrawn: candidate withdrew application
 */
export const COMPLETED_STATUSES = new Set([
    "Selected",
    "Offer",
    "Rejected",
    "Withdrawn"
]);

/**
 * Returns local midnight Date for today (or a provided Date reference).
 */
export function getLocalToday(referenceDate = new Date()) {
    return new Date(
        referenceDate.getFullYear(),
        referenceDate.getMonth(),
        referenceDate.getDate()
    );
}

/**
 * Parses YYYY-MM-DD or ISO date strings using their calendar date components
 * in the user's local timezone to prevent UTC midnight off-by-one-day shifts.
 * Returns null for empty or invalid calendar dates.
 */
export function parseLocalDate(value) {
    if (!value) return null;

    if (value instanceof Date) {
        if (Number.isNaN(value.getTime())) return null;
        return new Date(value.getFullYear(), value.getMonth(), value.getDate());
    }

    const raw = String(value).trim();
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(raw);
    if (!match) return null;

    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);

    if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
        return null;
    }

    const date = new Date(year, month - 1, day);

    if (
        date.getFullYear() !== year ||
        date.getMonth() !== month - 1 ||
        date.getDate() !== day
    ) {
        return null;
    }

    return date;
}

/**
 * Formats a stored date consistently in the user's local calendar.
 */
export function formatLocalDate(
    value,
    options = { day: "numeric", month: "short", year: "numeric" },
    locale = "en-IN"
) {
    const date = parseLocalDate(value);
    if (!date) return "—";
    return date.toLocaleDateString(locale, options);
}

/**
 * Computes all application statistics from a single source of truth.
 * Guarantees:
 * - Each application belongs to one status bucket (sum of statusCounts === totalApplications for valid statuses).
 * - Offer and Selected are tracked separately.
 * - Upcoming applications (unique apps with >= 1 future/today date) are distinct from upcoming events.
 * - Date comparisons use local midnight so today's events are never treated as past.
 */
export function computeApplicationStats(applications = [], referenceDate = new Date()) {
    const list = Array.isArray(applications) ? applications.filter(Boolean) : [];
    const today = getLocalToday(referenceDate);
    const currentMonth = today.getMonth();
    const currentYear = today.getFullYear();

    const statusCounts = APPLICATION_STATUSES.reduce((acc, status) => {
        acc[status] = 0;
        return acc;
    }, {});

    let currentMonthCount = 0;
    let completedCount = 0;

    const upcomingEvents = [];
    const upcomingApplicationKeys = new Set();
    const upcomingInterviews = [];

    for (let index = 0; index < list.length; index += 1) {
        const app = list[index];
        const status = typeof app.status === "string" ? app.status.trim() : "";

        if (Object.prototype.hasOwnProperty.call(statusCounts, status)) {
            statusCounts[status] += 1;
        }

        if (COMPLETED_STATUSES.has(status)) {
            completedCount += 1;
        }

        const appDate = parseLocalDate(app.applicationDate);
        if (
            appDate &&
            appDate.getMonth() === currentMonth &&
            appDate.getFullYear() === currentYear
        ) {
            currentMonthCount += 1;
        }

        const appKey = String(app._id || app.id || index);
        const eventDescriptors = [
            { field: "interviewDate", eventType: "interview", eventLabel: "Interview" },
            {
                field: "expectedResponseDate",
                eventType: "response",
                eventLabel: "Expected Response"
            },
            { field: "deadline", eventType: "deadline", eventLabel: "Deadline" }
        ];

        for (const descriptor of eventDescriptors) {
            const eventDateObj = parseLocalDate(app[descriptor.field]);
            if (eventDateObj && eventDateObj >= today) {
                upcomingApplicationKeys.add(appKey);
                upcomingEvents.push({
                    ...app,
                    eventType: descriptor.eventType,
                    eventLabel: descriptor.eventLabel,
                    eventDate: app[descriptor.field],
                    eventDateObj
                });

                if (descriptor.field === "interviewDate") {
                    upcomingInterviews.push({
                        ...app,
                        interviewDateObj: eventDateObj
                    });
                }
            }
        }
    }

    upcomingEvents.sort((a, b) => a.eventDateObj - b.eventDateObj);
    upcomingInterviews.sort((a, b) => a.interviewDateObj - b.interviewDateObj);

    const totalApplications = list.length;
    const completionRate =
        totalApplications > 0
            ? Math.round((completedCount / totalApplications) * 100)
            : 0;

    const recentApplications = [...list]
        .sort((a, b) => {
            const dateA = parseLocalDate(a.applicationDate)?.getTime() || 0;
            const dateB = parseLocalDate(b.applicationDate)?.getTime() || 0;
            return dateB - dateA;
        })
        .slice(0, 5);

    return {
        totalApplications,
        statusCounts,
        currentMonthCount,
        completedCount,
        completionRate,
        upcomingApplicationsCount: upcomingApplicationKeys.size,
        upcomingEventsCount: upcomingEvents.length,
        upcomingEvents,
        upcomingInterviews,
        recentApplications
    };
}
