import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import AuthProvider from "./context/Auth/AuthProvider";
import SocketProvider from "./context/Socket/SocketProvider";
import ChatProvider from "./context/Chat/ChatProvider";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Chat from "./pages/Chat";
import useAuth from "./hooks/useAuth";

// ─── Protected Route ──────────────────────────────────────────────────────────
const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) return <div className="app-loading">Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;

  return children;
};

// ─── Public Route (redirect if already logged in) ─────────────────────────────
const PublicRoute = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) return <div className="app-loading">Loading...</div>;
  if (user) return <Navigate to="/" replace />;

  return children;
};

// ─── Inner App (needs AuthContext) ────────────────────────────────────────────
const AppRoutes = () => {
  return (
    <Routes>
      <Route
        path="/login"
        element={
          <PublicRoute>
            <Login />
          </PublicRoute>
        }
      />
      <Route
        path="/register"
        element={
          <PublicRoute>
            <Register />
          </PublicRoute>
        }
      />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <SocketProvider>
              <ChatProvider>
                <Chat />
              </ChatProvider>
            </SocketProvider>
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

// ─── Root App ─────────────────────────────────────────────────────────────────
const App = () => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Toaster position="top-right" />
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
};

export default App;