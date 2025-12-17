import React, { useState, useEffect } from "react";
import { Users, CheckCircle, Camera, Plus } from "lucide-react";
import EmployeeList from "./EmployeeList.jsx";
import AddEmployeeForm from "./AddEmployeeForm.jsx";
import { getAttendance } from "../../lib/api";

export default function Dashboard({ employees, onAddEmployee }) {
  const [activeTab, setActiveTab] = useState("list");
  const [attendance, setAttendance] = useState([]);
  const [attendanceError, setAttendanceError] = useState("");
  const [presentTodayCount, setPresentTodayCount] = useState(0);
  const [loadingAttendance, setLoadingAttendance] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        setLoadingAttendance(true);
        setAttendanceError("");
        const data = await getAttendance();
        setAttendance(data || []);

        // compute unique names for today
        const today = new Date().toISOString().split("T")[0]; // YYYY-MM-DD
        const names = new Set(
          (data || []).filter((r) => r.date === today).map((r) => r.name)
        );
        setPresentTodayCount(names.size);
      } catch (e) {
        console.error(e);
        setAttendanceError("Failed to load attendance");
      } finally {
        setLoadingAttendance(false);
      }
    };
    load();
  }, []);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500 font-medium">
                Total Employees
              </p>
              <h3 className="text-3xl font-bold text-slate-800 mt-1">
                {employees.length}
              </h3>
            </div>
            <div className="bg-blue-50 p-3 rounded-lg">
              <Users className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500 font-medium">
                Present Today
              </p>
              <h3 className="text-3xl font-bold text-slate-800 mt-1">
                {loadingAttendance ? "..." : presentTodayCount}
              </h3>
            </div>
            <div className="bg-green-50 p-3 rounded-lg">
              <CheckCircle className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500 font-medium">
                System Status
              </p>
              <h3 className="text-xl font-bold text-emerald-600 mt-1">
                Active
              </h3>
            </div>
            <div className="bg-emerald-50 p-3 rounded-lg">
              <Camera className="w-6 h-6 text-emerald-600" />
            </div>
          </div>
        </div>
      </div>

      {attendanceError && (
        <div className="p-3 bg-red-50 text-red-600 text-sm rounded-lg">
          {attendanceError}
        </div>
      )}

      <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
        <h4 className="text-sm font-semibold text-slate-700 mb-3">
          Recent Attendance
        </h4>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="py-2 px-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Name
                </th>
                <th className="py-2 px-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Time
                </th>
                <th className="py-2 px-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Date
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(attendance || [])
                .slice(-10)
                .reverse()
                .map((r, idx) => (
                  <tr key={idx} className="hover:bg-slate-50">
                    <td className="py-2 px-3 text-sm text-slate-800">
                      {r.name}
                    </td>
                    <td className="py-2 px-3 text-sm text-slate-600">
                      {r.time}
                    </td>
                    <td className="py-2 px-3 text-sm text-slate-600">
                      {r.date}
                    </td>
                  </tr>
                ))}
              {(!attendance || attendance.length === 0) && (
                <tr>
                  <td className="py-3 px-3 text-sm text-slate-500" colSpan={3}>
                    No attendance yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden min-h-[500px]">
        <div className="border-b border-slate-200 flex">
          <button
            onClick={() => setActiveTab("list")}
            className={`px-6 py-4 text-sm font-semibold flex items-center gap-2 transition-colors ${
              activeTab === "list"
                ? "border-b-2 border-indigo-600 text-indigo-600 bg-indigo-50/50"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
            }`}
          >
            <Users className="w-4 h-4" />
            Employee Directory
          </button>
          <button
            onClick={() => setActiveTab("add")}
            className={`px-6 py-4 text-sm font-semibold flex items-center gap-2 transition-colors ${
              activeTab === "add"
                ? "border-b-2 border-indigo-600 text-indigo-600 bg-indigo-50/50"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
            }`}
          >
            <Plus className="w-4 h-4" />
            Add New Employee
          </button>
        </div>

        <div className="p-6">
          {activeTab === "list" ? (
            <EmployeeList employees={employees} />
          ) : (
            <AddEmployeeForm
              onAdd={(emp) => {
                onAddEmployee(emp);
                setActiveTab("list");
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}
