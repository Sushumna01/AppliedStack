
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Applications from "./pages/Applications";
import Upcoming from "./pages/Upcoming";
import Resumes from "./pages/resumes/Resumes";
import CompanyResumes from "./pages/resumes/CompanyResumes";
import ProfileSettings from "./pages/settings/ProfileSettings";
import SecuritySettings from "./pages/settings/SecuritySettings";
import NotificationsSettings from "./pages/settings/NotificationsSettings";

import ProtectedRoute from "./components/ProtectedRoute";
import AppLayout from "./layouts/AppLayout";

function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<Navigate to="/login" replace />} />

                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />

                <Route
                    element={
                        <ProtectedRoute>
                            <AppLayout />
                        </ProtectedRoute>
                    }
                >
                    <Route path="/dashboard" element={<Dashboard />} />
                    <Route path="/applications" element={<Applications />} />
                    <Route path="/upcoming" element={<Upcoming />} />
                    <Route path="/resumes" element={<Resumes />} />
                    <Route path="/resumes/:companyName" element={<CompanyResumes />} />
                    <Route
                        path="/settings"
                        element={<Navigate to="/settings/profile" replace />}
                    />
                    <Route path="/settings/profile" element={<ProfileSettings />} />
                    <Route path="/settings/security" element={<SecuritySettings />} />
                    <Route
                        path="/settings/notifications"
                        element={<NotificationsSettings />}
                    />
                </Route>
            </Routes>
        </BrowserRouter>
    );
}

export default App;
