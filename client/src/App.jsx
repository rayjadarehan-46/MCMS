import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import TransactionHistory from "./pages/TransactionHistory";
import Login from "./pages/Login";
import Register from "./pages/Register";
import CustomerDashboard from "./pages/CustomerDashboard";
import OwnerDashboard from "./pages/OwnerDashboard";
import OwnerCustomers from "./pages/OwnerCustomers";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";

function LoadingScreen() {
    return <div className="loading-screen">MCMS</div>;
}

function HomeRedirect() {
    const { user, loading } = useAuth();

    if (loading) return <LoadingScreen />;

    if (!user) return <Navigate to="/login" replace />;

    return (
        <Navigate
            to={user.role === "OWNER" ? "/owner" : "/customer"}
            replace
        />
    );
}

function GuestRoute({ children }) {
    const { user, loading } = useAuth();

    if (loading) return <LoadingScreen />;

    if (user) {
        return (
            <Navigate
                to={user.role === "OWNER" ? "/owner" : "/customer"}
                replace
            />
        );
    }

    return children;
}

function ProtectedRoute({ children, role }) {
    const { user, loading } = useAuth();

    if (loading) return <LoadingScreen />;

    if (!user) return <Navigate to="/login" replace />;

    if (role && user.role !== role) {
        return (
            <Navigate
                to={user.role === "OWNER" ? "/owner" : "/customer"}
                replace
            />
        );
    }

    return children;
}

function AppRoutes() {
    return (
        <Routes>
            <Route path="/" element={<HomeRedirect />} />

            <Route
                path="/login"
                element={
                    <GuestRoute>
                        <Login />
                    </GuestRoute>
                }
            />

            <Route
                path="/register"
                element={
                    <GuestRoute>
                        <Register />
                    </GuestRoute>
                }
            />

            <Route
                path="/customer"
                element={
                    <ProtectedRoute role="CUSTOMER">
                        <CustomerDashboard />
                    </ProtectedRoute>
                }
            />
            <Route
                path="/customer/history"
                element={
                    <ProtectedRoute role="CUSTOMER">
                        <TransactionHistory />
                    </ProtectedRoute>
                }
            />

            <Route
                path="/owner"
                element={
                    <ProtectedRoute role="OWNER">
                        <OwnerDashboard />
                    </ProtectedRoute>
                }
            />
            <Route
                path="/owner/customers"
                element={
                    <ProtectedRoute role="OWNER">
                        <OwnerCustomers />
                    </ProtectedRoute>
                }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />

            <Route path="/reset-password" element={<ResetPassword />} />
        </Routes>
    );
}

export default function App() {
    return (
        <AuthProvider>
            <BrowserRouter>
                <AppRoutes />
            </BrowserRouter>
        </AuthProvider>
    );
}