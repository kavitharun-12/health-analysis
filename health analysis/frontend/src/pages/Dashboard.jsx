import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { getPatients, deletePatient, generatePlan } from '../api/client';
import toast from 'react-hot-toast';

export default function Dashboard() {
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(null);
  const navigate = useNavigate();

  useEffect(() => { fetchPatients(); }, []);

  const fetchPatients = async () => {
    try {
      const res = await getPatients();
      setPatients(res.data);
    } catch (err) {
      toast.error('Failed to load patients');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id, e) => {
    e.stopPropagation();
    if (!confirm('Delete this patient?')) return;
    try {
      await deletePatient(id);
      setPatients(prev => prev.filter(p => p.id !== id));
      toast.success('Patient deleted');
    } catch {
      toast.error('Delete failed');
    }
  };

  const handleGenerate = async (id, e) => {
    e.stopPropagation();
    setGenerating(id);
    try {
      await generatePlan(id);
      toast.success('Treatment plan generated!');
      navigate(`/plan/${id}`);
    } catch {
      toast.error('Plan generation failed');
    } finally {
      setGenerating(null);
    }
  };

  return (
    <div className="fade-in">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h2>🏥 Patient Dashboard</h2>
          <p>Manage patients and generate AI-powered treatment plans</p>
        </div>
        <Link to="/new-patient" className="btn btn-primary btn-lg">
          + New Patient
        </Link>
      </div>

      {/* Stats */}
      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-icon cyan">👥</div>
          <div>
            <div className="stat-value">{patients.length}</div>
            <div className="stat-label">Total Patients</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon purple">🧬</div>
          <div>
            <div className="stat-value">{patients.filter(p => (p.genetic_markers || []).length > 0).length}</div>
            <div className="stat-label">With Genetic Data</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon green">📋</div>
          <div>
            <div className="stat-value">{patients.filter(p => (p.current_medications || []).length > 1).length}</div>
            <div className="stat-label">Polypharmacy Risk</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon amber">⚡</div>
          <div>
            <div className="stat-value pulse">{patients.length > 0 ? 'Active' : '—'}</div>
            <div className="stat-label">System Status</div>
          </div>
        </div>
      </div>

      {/* Patient List */}
      {loading ? (
        <div className="empty-state">
          <div className="loading-spinner" style={{ margin: '0 auto 1rem' }}></div>
          <p>Loading patients...</p>
        </div>
      ) : patients.length === 0 ? (
        <div className="empty-state">
          <div className="icon">🩺</div>
          <h3>No Patients Yet</h3>
          <p>Add your first patient to get started with AI-powered treatment planning</p>
          <Link to="/new-patient" className="btn btn-primary">+ Add Patient</Link>
        </div>
      ) : (
        <div className="patient-grid">
          {patients.map((p, idx) => (
            <div
              key={p.id}
              className="patient-card fade-in"
              style={{ animationDelay: `${idx * 0.05}s` }}
              onClick={() => navigate(`/plan/${p.id}`)}
            >
              <div className="patient-name">{p.name}</div>
              <div className="patient-meta">
                {p.age}y • {p.sex} • {p.blood_type || 'N/A'} • ID #{p.id}
              </div>
              <div className="patient-complaint">
                {p.chief_complaint}
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginBottom: '0.75rem' }}>
                {(p.medical_history || []).slice(0, 3).map((h, i) => (
                  <span key={i} className="badge badge-active">{h}</span>
                ))}
                {(p.allergies || []).map((a, i) => (
                  <span key={`a-${i}`} className="badge badge-major">⚠ {a}</span>
                ))}
              </div>

              <div className="patient-actions">
                <button
                  className="btn btn-primary btn-sm"
                  onClick={(e) => handleGenerate(p.id, e)}
                  disabled={generating === p.id}
                >
                  {generating === p.id ? '⏳ Generating...' : '🧠 Generate Plan'}
                </button>
                <button
                  className="btn btn-outline btn-sm"
                  onClick={(e) => { e.stopPropagation(); navigate(`/plan/${p.id}`); }}
                >
                  📄 View Plans
                </button>
                <button
                  className="btn btn-danger btn-sm"
                  onClick={(e) => handleDelete(p.id, e)}
                >
                  🗑
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
