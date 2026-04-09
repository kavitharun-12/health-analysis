import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import Dashboard from './pages/Dashboard';
import PatientForm from './pages/PatientForm';
import TreatmentPlan from './pages/TreatmentPlan';

function App() {
  return (
    <BrowserRouter>
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: '#1e293b',
            color: '#f1f5f9',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: '12px',
          },
        }}
      />

      {/* ── Navbar ───────────────────────────────────────────────── */}
      <nav className="navbar">
        <NavLink to="/" className="navbar-brand">
          <div className="logo-icon">🧬</div>
          <div>
            <h1>MedPlan AI</h1>
            <span>Personalized Treatment Engine</span>
          </div>
        </NavLink>
        <div className="navbar-links">
          <NavLink to="/" end className={({ isActive }) => isActive ? 'active' : ''}>
            Dashboard
          </NavLink>
          <NavLink to="/new-patient" className={({ isActive }) => isActive ? 'active' : ''}>
            New Patient
          </NavLink>
        </div>
      </nav>

      {/* ── Main Content ─────────────────────────────────────────── */}
      <main className="main-content">
        <div className="container">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/new-patient" element={<PatientForm />} />
            <Route path="/plan/:patientId" element={<TreatmentPlan />} />
          </Routes>
        </div>
      </main>
    </BrowserRouter>
  );
}

export default App;
