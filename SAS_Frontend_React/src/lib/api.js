const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';

export async function getAttendance() {
  const res = await fetch(`${API_URL}/attendance`, { credentials: 'omit' });
  if (!res.ok) throw new Error('Failed to fetch attendance');
  return res.json();
}

export async function markAttendance(imageBase64) {
  const res = await fetch(`${API_URL}/api/mark-attendance`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ image: imageBase64 }),
  });
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`Mark attendance failed: ${txt}`);
  }
  return res.json();
}

// optional: hooking AddEmployee to backend later
export async function addEmployee({ name, position, image }) {
  const res = await fetch(`${API_URL}/api/employees`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, position, image }),
  });
  if (!res.ok) throw new Error('Failed to add employee');
  return res.json();
}

// Get ALL Employees
export async function getEmployees() {
  const res = await fetch(`${API_URL}/api/employees`);
  if (!res.ok) throw new Error('Failed to fetch employees');
  return res.json(); // { employees: [...] }
}