
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./AppLayout.css";

function AppLayout() {
    const { logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate("/login");
    };

    return (
        <div className="dashboard-layout app-layout">

            <aside className="sidebar">

                {/* Logo and application name */}
                <div className="profile-section">
                    <div className="app-logo">💼</div>
                    <h2>AppliedStack</h2>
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

                    <NavLink
                        to="/settings"
                        className={({ isActive }) =>
                            `nav-link ${isActive ? "active" : ""}`
                        }
                    >
                        <span className="nav-icon">⚙</span>
                        Settings
                    </NavLink>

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
