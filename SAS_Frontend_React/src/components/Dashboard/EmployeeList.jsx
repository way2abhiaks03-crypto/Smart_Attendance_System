import React from 'react';
import { Users, Briefcase, Calendar } from 'lucide-react';

export default function EmployeeList({ employees }) {
  if (employees.length === 0) {
    return (
      <div className="text-center py-20 text-slate-500">
        <Users className="w-12 h-12 mx-auto mb-4 text-slate-300" />
        <p>No employees found. Add one to get started.</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="border-b border-slate-200">
            <th className="py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Employee</th>
            <th className="py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Position</th>
            <th className="py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Date Added</th>
            <th className="py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider text-right">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {employees.map((emp) => (
            <tr key={emp.id} className="hover:bg-slate-50 transition-colors">
              <td className="py-4 px-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center overflow-hidden border border-slate-300">
                    {emp.image ? (
                      <img src={"http://localhost:8000" + emp.image} alt={emp.name} className="w-full h-full object-cover" />
                    ) : (
                      <span className="font-bold text-slate-500 text-xs">{emp.name.split(' ').map(n=>n[0]).join('')}</span>
                    )}
                  </div>
                  <div>
                    <p className="font-medium text-slate-900">{emp.name}</p>
                    <p className="text-xs text-slate-500">ID: #{1000 + emp.id}</p>
                  </div>
                </div>
              </td>
              <td className="py-4 px-4">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-700">
                  <Briefcase className="w-3 h-3" />
                  {emp.position}
                </span>
              </td>
              <td className="py-4 px-4 text-sm text-slate-600">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-slate-400" />
                  {emp.joined}
                </div>
              </td>
              <td className="py-4 px-4 text-right">
                <span className="text-xs font-medium text-emerald-600 bg-emerald-50 px-2 py-1 rounded-md">Active</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}