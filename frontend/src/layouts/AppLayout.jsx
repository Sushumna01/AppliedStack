import { useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./AppLayout.css";

function BrandLogo() {
    return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="4" y="4" width="16" height="10" rx="2.5" />
            <path d="M9 4V3a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v1" />
            <path d="M6 17.5h12" />
            <path d="M8 21h8" />
        </svg>
    );
}

function ProfileIcon() {
    return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
            <circle cx="12" cy="7" r="4" />
        </svg>
    );
}

function SecurityIcon() {
    return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            <path d="M9 12l2 2 4-4" />
        </svg>
    );
}

function NotificationsIcon() {
    return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
            <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
    );
}

function ChevronIcon({ open }) {
    return (
        <svg
            className={`settings-chevron ${open ? "open" : ""}`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <polyline points="9 18 15 12 9 6" />
        </svg>
    );
}

function AppLayout() {
    const { logout } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    const isSettingsRoute = location.pathname.startsWith("/settings");
    const [wasSettingsRoute, setWasSettingsRoute] = useState(isSettingsRoute);
    const [isSettingsOpen, setIsSettingsOpen] = useState(isSettingsRoute);

    if (isSettingsRoute !== wasSettingsRoute) {
        setWasSettingsRoute(isSettingsRoute);
        if (isSettingsRoute) {
            setIsSettingsOpen(true);
        }
    }

    const handleLogout = () => {
        logout();
        navigate("/login");
    };

    const handleToggleSettings = () => {
        setIsSettingsOpen((prev) => !prev);
    };

    return (
        <div className="dashboard-layout app-layout">

            <aside className="sidebar">

                {/* Logo and application name */}
                <div className="profile-section">
                    <div className="app-logo">
                        <BrandLogo />
                    </div>
                    <h2>
                        Applied<span className="brand-highlight">Stack</span>
                    </h2>
                </div>

                {/* Main navigation */}
                <nav className="sidebar-navigation">

                    <NavLink
                        to="/dashboard"
                        className={({ isActive }) =>
                            `nav-link ${isActive ? "active" : ""}`
                        }
                    >
                        <span className="nav-icon">▦</span>
                        Dashboard
                    </NavLink>

                    <NavLink
                        to="/applications"
                        className={({ isActive }) =>
                            `nav-link ${isActive ? "active" : ""}`
                        }
                    >
                        <span className="nav-icon">▤</span>
                        Applications
                    </NavLink>

                    <NavLink
                        to="/upcoming"
                        className={({ isActive }) =>
                            `nav-link ${isActive ? "active" : ""}`
                        }
                    >
                        <span className="nav-icon">◷</span>
                        Upcoming
                    </NavLink>

                    <NavLink
                        to="/resumes"
                        className={({ isActive }) =>
                            `nav-link ${isActive ? "active" : ""}`
                        }
                    >
                        <span className="nav-icon">▣</span>
                        Resumes
                    </NavLink>

                </nav>

                {/* Bottom navigation */}
                <div className="sidebar-bottom">

                    <div className="settings-nav-group">
                        <button
                            type="button"
                            className={`nav-link settings-trigger ${
                                isSettingsOpen || isSettingsRoute ? "active" : ""
                            }`}
                            onClick={handleToggleSettings}
                            aria-expanded={isSettingsOpen}
                            aria-controls="sidebar-settings-submenu"
                        >
                            <span className="settings-trigger-label">
                                <span className="nav-icon">⚙</span>
                                <span>Settings</span>
                            </span>
                            <ChevronIcon open={isSettingsOpen} />
                        </button>

                        {isSettingsOpen && (
                            <div
                                id="sidebar-settings-submenu"
                                className="settings-submenu"
                                role="region"
                                aria-label="Settings submenu"
                            >
                                <NavLink
                                    to="/settings/profile"
                                    className={({ isActive }) =>
                                        `settings-sublink ${isActive ? "active" : ""}`
                                    }
                                >
                                    <span className="settings-subicon">
                                        <ProfileIcon />
                                    </span>
                                    <span>Profile Settings</span>
                                </NavLink>

                                <NavLink
                                    to="/settings/security"
                                    className={({ isActive }) =>
                                        `settings-sublink ${isActive ? "active" : ""}`
                                    }
                                >
                                    <span className="settings-subicon">
                                        <SecurityIcon />
                                    </span>
                                    <span>Security</span>
                                </NavLink>

                                <NavLink
                                    to="/settings/notifications"
                                    className={({ isActive }) =>
                                        `settings-sublink ${isActive ? "active" : ""}`
                                    }
                                >
                                    <span className="settings-subicon">
                                        <NotificationsIcon />
                                    </span>
                                    <span>Notifications</span>
                                </NavLink>
                            </div>
                        )}
                    </div>

                    <button
                        type="button"
                        className="nav-link logout-button"
                        onClick={handleLogout}
                    >
                        <span className="nav-icon">⇥</span>
                        Logout
                    </button>

                </div>

            </aside>

            <main className="dashboard-main app-main">
                <Outlet />
            </main>

        </div>
    );
}

export default AppLayout;
