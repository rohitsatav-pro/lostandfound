import { Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar.jsx";
import Footer from "./components/Footer.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import Home from "./pages/Home.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import ForgotPassword from "./pages/ForgotPassword.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import ReportLost from "./pages/ReportLost.jsx";
import ReportFound from "./pages/ReportFound.jsx";
import BrowseItems from "./pages/BrowseItems.jsx";
import ItemDetails from "./pages/ItemDetails.jsx";
import MatchResults from "./pages/MatchResults.jsx";
import Claims from "./pages/Claims.jsx";
import Notifications from "./pages/Notifications.jsx";
import AdminClaims from "./pages/AdminClaims.jsx";
import AdminDashboard from "./pages/AdminDashboard.jsx";
import SecurityDesk from "./pages/SecurityDesk.jsx";
import Placeholder from "./pages/Placeholder.jsx";
import StatusBanner from "./pages/StatusBanner.jsx";

export default function App() {
  return (
    <>
      <Navbar />
      <StatusBanner />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/report-lost" element={<ProtectedRoute><ReportLost /></ProtectedRoute>} />
          <Route path="/report-found" element={<ProtectedRoute><ReportFound /></ProtectedRoute>} />
          <Route path="/browse" element={<ProtectedRoute><BrowseItems /></ProtectedRoute>} />
          <Route path="/items/:id" element={<ProtectedRoute><ItemDetails /></ProtectedRoute>} />
          <Route path="/matches/:id" element={<ProtectedRoute><MatchResults /></ProtectedRoute>} />
          <Route path="/claims" element={<ProtectedRoute><Claims /></ProtectedRoute>} />
          <Route path="/notifications" element={<ProtectedRoute><Notifications /></ProtectedRoute>} />
          <Route path="/admin/claims" element={<ProtectedRoute roles={["admin"]}><AdminClaims /></ProtectedRoute>} />
          <Route path="/admin" element={<ProtectedRoute roles={["admin"]}><AdminDashboard /></ProtectedRoute>} />
          <Route path="/security" element={<ProtectedRoute roles={["admin", "security"]}><SecurityDesk /></ProtectedRoute>} />
          <Route path="*" element={<Placeholder title="Page not found" phase="no phase (check the address)" />} />
        </Routes>
      </main>
      <Footer />
    </>
  );
}
