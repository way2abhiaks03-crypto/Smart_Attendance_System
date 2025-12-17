import React, { useEffect, useState } from "react";
import { Camera, LogOut } from "lucide-react";
import LandingPage from "./components/LandingPage.jsx";
import LoginPage from "./components/LoginPage.jsx";
import Dashboard from "./components/Dashboard/Dashboard.jsx";
import { getEmployees } from "./lib/api";

export default function App() {
  const [currentView, setCurrentView] = useState("landing");
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [employees, setEmployees] = useState([]);
  const [loadingEmployees, setLoadingEmployees] = useState(false);
  const [employeesError, setEmployeesError] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        setLoadingEmployees(true);
        setEmployeesError("");
        const data = await getEmployees();
        setEmployees(data?.employees || []);
      } catch (e) {
        console.error(e);
        setEmployeesError("Failed to load employees");
      } finally {
        setLoadingEmployees(false);
      }
    };
    load();
  }, []);

  const handleLoginSuccess = () => {
    setIsAuthenticated(true);
    setCurrentView("dashboard");
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setCurrentView("landing");
  };

  const handleAddEmployee = (newEmployee) => {
    setEmployees((prev) => [newEmployee, ...prev]);
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-800">
      <nav className="bg-white shadow-sm border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex justify-between items-center">
          <div
            className="flex items-center gap-2 cursor-pointer"
            onClick={() => setCurrentView("landing")}
          >
            <div className="bg-indigo-600 p-2 rounded-lg">
              <Camera className="w-6 h-6 text-white" />
            </div>
            <span className="text-xl font-bold text-indigo-900">
              SmartAttend
            </span>
          </div>

          <div>
            {currentView === "dashboard" ? (
              <button
                onClick={handleLogout}
                className="flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-red-600 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                Logout
              </button>
            ) : currentView === "landing" ? (
              <button
                onClick={() => setCurrentView("login")}
                className="text-sm font-medium text-indigo-600 hover:text-indigo-800"
              >
                Admin Login
              </button>
            ) : (
              <button
                onClick={() => setCurrentView("landing")}
                className="text-sm font-medium text-slate-600 hover:text-slate-900"
              >
                Back to Home
              </button>
            )}
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">
        {currentView === "landing" && <LandingPage />}
        {currentView === "login" && <LoginPage onLogin={handleLoginSuccess} />}
        {currentView === "dashboard" && isAuthenticated && (
          <Dashboard employees={employees} onAddEmployee={handleAddEmployee} />
        )}
      </main>
    </div>
  );
}
