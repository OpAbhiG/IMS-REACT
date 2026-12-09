import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

export default function Login() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: '', password: '', hospital: '' });
  const [error, setError] = useState('');
  const [hospitals, setHospitals] = useState([]);

  useEffect(() => {
    fetch(`${import.meta.env.VITE_API_URL}/api/hospitals`)
      .then((r) => r.json())
      .then(setHospitals)
      .catch(() => setError('Could not load hospitals. Is the backend running?'));
  }, []);

  const allowedUsers = [
    { username: 'a@123', password: 'A@123', name: 'Administrator',
      hospitals: ['hv-desai', 'shankarsheth-sable', 'kantalaxmi-shah'] },
    { username: 'nilesh', password: 'Hvd@123', name: 'Nilesh Sabale', hospitals: ['hv-desai'] },
    { username: 'komal', password: 'Hvd@123', name: 'Komal Mane', hospitals: ['hv-desai'] },
    { username: 'pramod', password: 'Hvd@123', name: 'Pramod Garad', hospitals: ['hv-desai'] },
    { username: 'kalpesh', password: 'Hvd@123', name: 'Kalpesh', hospitals: ['hv-desai'] },
    { username: 'affan', password: 'Hvd@123', name: 'Afaann Shaikh', hospitals: ['hv-desai'] },
    { username: 'nilesh_k', password: 'Hvd@123', name: 'Nilesh Sabale', hospitals: ['kantalaxmi-shah'] },
    { username: 'komal_k', password: 'Hvd@123', name: 'Komal Mane', hospitals: ['kantalaxmi-shah'] },
    { username: 'komal_s', password: 'Hvd@123', name: 'Komal Mane', hospitals: ['shankarsheth-sable'] },
    { username: 'abhishek', password: 'Hvd@123', name: 'Abhishek Gholap', hospitals: ['shankarsheth-sable'] },
    { username: 'nilesh_s', password: 'Hvd@123', name: 'Nilesh Sabale', hospitals: ['shankarsheth-sable'] },

    // add other users here, e.g. abhishek, pramod, afhaan, kalpesh, user, user1
  ];

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    const matchedUser = allowedUsers.find(
      (u) => u.username.toLowerCase() === form.username.trim().toLowerCase() && u.password === form.password
    );
    const hospitalObj = hospitals.find((h) => h.code === form.hospital);

    if (matchedUser && hospitalObj && matchedUser.hospitals.includes(form.hospital)) {
      localStorage.setItem('isLoggedIn', 'true');
      localStorage.setItem('username', matchedUser.username);
      localStorage.setItem('displayName', matchedUser.name || matchedUser.username);
      localStorage.setItem('selectedHospital', hospitalObj.code);
      localStorage.setItem('selectedHospitalName', hospitalObj.name);
      navigate('/dashboard', { replace: true });
    } else {
      setError('Invalid credentials, or you do not have access to this hospital');
    }
  };

  return (
    <div className="login-container d-flex align-items-center justify-content-center">
      <div className="login-card card">
        <div className="card-body p-5">
          <div className="text-center mb-5">
            <h1 className="fw-bold text-primary mb-2" style={{ fontFamily: 'Poppins, sans-serif' }}>
              Inventory Manager
            </h1>
            <p className="text-muted">Professional Hospital Asset Management</p>
          </div>

          {error && <div className="alert alert-danger">{error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="mb-4">
              <label className="form-label fw-medium">Username</label>
              <input
                type="text"
                className="form-control"
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                required
              />
            </div>

            <div className="mb-4">
              <label className="form-label fw-medium">Password</label>
              <input
                type="password"
                className="form-control"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                required
              />
            </div>

            <div className="mb-4">
              <label className="form-label fw-medium">Select Hospital</label>
              <select
                className="form-select"
                value={form.hospital}
                onChange={(e) => setForm({ ...form, hospital: e.target.value })}
                required
              >
                <option value="">Choose Location</option>
                {hospitals.map((h) => (
                  <option key={h.code} value={h.code}>{h.name}</option>
                ))}
              </select>
            </div>

            <button type="submit" className="btn btn-primary w-100 py-3">
              Sign In
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}