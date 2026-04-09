import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getPatient, generatePlan, getPlanHistory } from '../api/client';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import toast from 'react-hot-toast';

export default function TreatmentPlan() {
  const { patientId } = useParams();
  const [patient, setPatient] = useState(null);
  const [plan, setPlan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => { loadData(); }, [patientId]);

  const loadData = async () => {
    setLoading(true);
    try {
      const pRes = await getPatient(patientId);
      setPatient(pRes.data);
      const hRes = await getPlanHistory(patientId);
      if (hRes.data.length > 0) {
        const latest = hRes.data[0];
        setPlan(latest.plan_data || latest);
      }
    } catch {
      toast.error('Failed to load patient data');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const res = await generatePlan(patientId);
      setPlan(res.data);
      toast.success('Treatment plan generated!');
    } catch {
      toast.error('Generation failed — check backend');
    } finally {
      setGenerating(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-overlay" style={{ position: 'relative', minHeight: '60vh' }}>
        <div className="loading-spinner"></div>
        <div className="loading-text">Loading patient data...</div>
      </div>
    );
  }

  if (!patient) {
    return (
      <div className="empty-state">
        <div className="icon">❌</div>
        <h3>Patient not found</h3>
        <Link to="/" className="btn btn-primary">Back to Dashboard</Link>
      </div>
    );
  }

  const tabs = [
    { id: 'overview', label: '📋 Plan Overview' },
    { id: 'summary', label: '👤 Clinical Summary' },
    { id: 'medications', label: '💊 Medications' },
    { id: 'interactions', label: '⚠️ Safety' },
    { id: 'outcomes', label: '📈 Outcomes' },
    { id: 'monitoring', label: '🔬 Monitoring' },
    { id: 'patient', label: '🤝 Patient Guide' },
    { id: 'references', label: '📚 Evidence' },
  ];

  // Prepare chart data from outcome predictions
  const getChartData = () => {
    if (!plan?.outcome_predictions?.timeline) return [];
    return plan.outcome_predictions.timeline.map(t => ({
      name: t.metric,
      data: [
        { month: 'Baseline', value: t.baseline },
        { month: '3 Months', value: t.month_3 },
        { month: '6 Months', value: t.month_6 },
        { month: '12 Months', value: t.month_12 },
      ],
      target: t.target,
      unit: t.unit
    }));
  };

  const CHART_COLORS = ['#06b6d4', '#8b5cf6', '#10b981', '#f59e0b'];

  return (
    <div className="fade-in">
      {/* ── Patient Header ────────────────────────────────────── */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h2 style={{ marginBottom: '0.25rem' }}>{patient.name}</h2>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '0.5rem' }}>
              {patient.age}y • {patient.sex} • {patient.weight}kg • {patient.height}cm • {patient.blood_type || 'N/A'}
            </div>
            <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              <strong>Chief Complaint:</strong> {patient.chief_complaint}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '0.75rem' }}>
              {(patient.medical_history || []).map((h, i) => <span key={i} className="badge badge-active">{h}</span>)}
              {(patient.allergies || []).map((a, i) => <span key={`a${i}`} className="badge badge-major">⚠ {a}</span>)}
              {(patient.genetic_markers || []).map((g, i) => <span key={`g${i}`} className="badge" style={{ background: 'rgba(139,92,246,0.15)', color: '#8b5cf6', border: '1px solid rgba(139,92,246,0.3)' }}>🧬 {g}</span>)}
            </div>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button className="btn btn-primary" onClick={handleGenerate} disabled={generating}>
              {generating ? '⏳ Generating...' : '🧠 Generate Plan'}
            </button>
            <Link to="/" className="btn btn-outline">← Dashboard</Link>
          </div>
        </div>
      </div>

      {/* ── Generating Overlay ────────────────────────────────── */}
      {generating && (
        <div className="loading-overlay">
          <div className="loading-spinner"></div>
          <div className="loading-text">
            <div className="highlight">🧠 AI Treatment Plan Generation</div>
            <br />Analyzing patient profile...<br />Searching PubMed for evidence...<br />Checking drug interactions...<br />Computing outcome predictions...
          </div>
        </div>
      )}

      {/* ── No plan yet ───────────────────────────────────────── */}
      {!plan && !generating && (
        <div className="empty-state">
          <div className="icon">📋</div>
          <h3>No Treatment Plan Yet</h3>
          <p>Click "Generate Plan" to create an AI-powered personalized treatment plan</p>
          <button className="btn btn-primary btn-lg" onClick={handleGenerate}>🧠 Generate Treatment Plan</button>
        </div>
      )}

      {/* ── Plan Viewer ───────────────────────────────────────── */}
      {plan && !generating && (
        <>
          <div className="plan-tabs">
            {tabs.map(t => (
              <button key={t.id} className={`plan-tab ${activeTab === t.id ? 'active' : ''}`}
                onClick={() => setActiveTab(t.id)}>{t.label}</button>
            ))}
          </div>

          {/* ── Overview Tab ──────────────────────────────────── */}
          {activeTab === 'overview' && (
            <div className="fade-in">
              <div className="card" style={{ marginBottom: '1.25rem', borderLeft: '4px solid var(--accent-primary)' }}>
                <h3 style={{ marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '1.2rem' }}>🩺</span> Diagnosis & Risk Stratification
                </h3>
                <div style={{ marginBottom: '1rem' }}>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Working Diagnosis</div>
                  <p style={{ color: 'var(--text-primary)', fontSize: '1.1rem', fontWeight: 500 }}>{plan.diagnosis}</p>
                </div>
                <div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Risk Assessment</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span className={`badge badge-${(plan.risk_assessment || '').toLowerCase().includes('high') ? 'major' : (plan.risk_assessment || '').toLowerCase().includes('moderate') ? 'amber' : 'active'}`}>
                      {plan.risk_assessment}
                    </span>
                  </div>
                </div>
              </div>

              <div className="card" style={{ marginBottom: '1.25rem' }}>
                <h3 style={{ marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '1.2rem' }}>🎯</span> Treatment Strategy
                </h3>
                <p style={{ color: 'var(--text-secondary)', marginBottom: '1rem', lineHeight: '1.6', fontStyle: 'italic' }}>
                  "{plan.treatment_plan?.rationale}"
                </p>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>Core Objectives:</div>
                <ul style={{ listStyle: 'none', padding: 0 }}>
                  {(plan.treatment_goals || []).map((g, i) => (
                    <li key={i} style={{ padding: '8px 0', borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)', display: 'flex', gap: '10px' }}>
                      <span style={{ color: 'var(--accent-green)' }}>✓</span> {g}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="outcome-grid" style={{ marginBottom: '1.25rem' }}>
                <div className="card">
                  <h4 style={{ marginBottom: '1rem', color: 'var(--accent-primary)' }}>🏃 Lifestyle & Non-Pharma</h4>
                  <ul style={{ listStyle: 'none', padding: 0 }}>
                    {(plan.non_pharmacological || []).map((n, i) => (
                      <li key={i} style={{ padding: '8px 0', borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                        • {n}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="card">
                  <h4 style={{ marginBottom: '1rem', color: 'var(--accent-secondary)' }}>⚡ Special Considerations</h4>
                  {(plan.special_considerations || []).map((s, i) => (
                    <div key={i} style={{ padding: '8px 12px', marginBottom: '0.5rem', background: 'rgba(139,92,246,0.05)', borderRadius: '8px', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                      • {s}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ── Clinical Summary Tab ──────────────────────────── */}
          {activeTab === 'summary' && (
            <div className="fade-in">
              <div className="card" style={{ marginBottom: '1.25rem' }}>
                <h3 style={{ marginBottom: '1rem' }}>👤 Integrated Patient Summary</h3>
                <div style={{ color: 'var(--text-secondary)', lineHeight: '1.8', whiteSpace: 'pre-wrap', fontSize: '1.05rem' }}>
                  {plan.patient_summary}
                </div>
              </div>
              
              <div className="card">
                <h3 style={{ marginBottom: '1rem' }}>👨‍⚕️ Specialist Referrals</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {(plan.specialist_referrals || []).map((ref, i) => (
                    <div key={i} style={{ padding: '12px 15px', background: 'var(--bg-glass)', borderRadius: '10px', display: 'flex', alignItems: 'center', gap: '12px', border: '1px solid var(--border-color)' }}>
                      <span style={{ fontSize: '1.2rem' }}>🏥</span>
                      <span style={{ color: 'var(--text-primary)' }}>{ref}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ── Medications Tab ───────────────────────────────── */}
          {activeTab === 'medications' && (
            <div className="fade-in">
              <h3 style={{ marginBottom: '1rem' }}>💊 Pharmacological Treatment ({(plan.pharmacological || []).length} medications)</h3>
              {(plan.pharmacological || []).map((drug, i) => (
                <div key={i} className="drug-card">
                  <h4>
                    💊 {drug.drug}
                    {drug.evidence_level && (
                      <span className={`badge badge-evidence-${(drug.evidence_level || 'b').toLowerCase()}`}>
                        Level {drug.evidence_level}
                      </span>
                    )}
                  </h4>
                  <div className="drug-detail">
                    <div className="drug-detail-item"><div className="label">Dose</div><div className="value">{drug.dose}</div></div>
                    <div className="drug-detail-item"><div className="label">Route</div><div className="value">{drug.route}</div></div>
                    <div className="drug-detail-item"><div className="label">Frequency</div><div className="value">{drug.frequency}</div></div>
                    <div className="drug-detail-item"><div className="label">Duration</div><div className="value">{drug.duration}</div></div>
                  </div>
                  {drug.rationale && (
                    <div style={{ marginTop: '0.75rem', padding: '8px 12px', background: 'rgba(6,182,212,0.05)', borderRadius: '8px', fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: '1.6' }}>
                      <strong style={{ color: 'var(--accent-primary)' }}>Rationale:</strong> {drug.rationale}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* ── Interactions Tab ──────────────────────────────── */}
          {activeTab === 'interactions' && (
            <div className="fade-in">
              <h3 style={{ marginBottom: '1rem' }}>⚠️ Drug Interaction Analysis</h3>
              {(plan.drug_interactions || []).length === 0 ? (
                <div className="card" style={{ textAlign: 'center', padding: '2rem' }}>
                  <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>✅</div>
                  <h4 style={{ color: 'var(--accent-green)' }}>No Significant Interactions Detected</h4>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>All medications appear safe together</p>
                </div>
              ) : (
                (plan.drug_interactions || []).map((inter, i) => (
                  <div key={i} className={`interaction-card ${inter.severity?.toLowerCase()}`}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                      <h4 style={{ fontSize: '1rem' }}>
                        {inter.drug_pair?.[0]} ↔ {inter.drug_pair?.[1]}
                      </h4>
                      <span className={`badge badge-${inter.severity?.toLowerCase()}`}>{inter.severity}</span>
                    </div>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: '0.5rem' }}>{inter.description}</p>
                    {inter.mechanism && (
                      <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: '0.5rem' }}>
                        <strong>Mechanism:</strong> {inter.mechanism}
                      </p>
                    )}
                    <div style={{ padding: '8px 12px', background: 'rgba(6,182,212,0.05)', borderRadius: '8px', fontSize: '0.85rem', color: 'var(--accent-primary)' }}>
                      💡 <strong>Recommendation:</strong> {inter.recommendation}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* ── Outcomes Tab ──────────────────────────────────── */}
          {activeTab === 'outcomes' && (
            <div className="fade-in">
              <h3 style={{ marginBottom: '1rem' }}>📈 Outcome Predictions</h3>

              {/* Adherence */}
              {plan.outcome_predictions?.adherence_probability && (
                <div className="card" style={{ marginBottom: '1.25rem' }}>
                  <h4 style={{ marginBottom: '0.75rem', fontSize: '0.9rem', color: 'var(--text-muted)' }}>Treatment Adherence Probability</h4>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <div style={{ fontSize: '2.5rem', fontWeight: 700, color: plan.outcome_predictions.adherence_probability > 70 ? 'var(--accent-green)' : 'var(--accent-amber)' }}>
                      {plan.outcome_predictions.adherence_probability}%
                    </div>
                    <div style={{ flex: 1, height: '12px', background: 'var(--bg-glass)', borderRadius: '6px', overflow: 'hidden' }}>
                      <div style={{
                        width: `${plan.outcome_predictions.adherence_probability}%`,
                        height: '100%',
                        background: plan.outcome_predictions.adherence_probability > 70 ? 'var(--gradient-primary)' : 'var(--accent-amber)',
                        borderRadius: '6px',
                        transition: 'width 1s ease'
                      }}></div>
                    </div>
                  </div>
                </div>
              )}

              {/* Timeline Charts */}
              {getChartData().map((chart, idx) => (
                <div key={idx} className="card" style={{ marginBottom: '1.25rem' }}>
                  <h4 style={{ marginBottom: '0.5rem' }}>{chart.name}</h4>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
                    Target: {chart.target} {chart.unit}
                  </p>
                  <ResponsiveContainer width="100%" height={220}>
                    <LineChart data={chart.data}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                      <XAxis dataKey="month" tick={{ fill: '#94a3b8', fontSize: 12 }} />
                      <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} />
                      <Tooltip
                        contentStyle={{ background: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: '#f1f5f9' }}
                      />
                      <ReferenceLine y={chart.target} stroke="#10b981" strokeDasharray="5 5" label={{ value: 'Target', fill: '#10b981', fontSize: 11 }} />
                      <Line type="monotone" dataKey="value" stroke={CHART_COLORS[idx % 4]} strokeWidth={3}
                        dot={{ r: 6, fill: CHART_COLORS[idx % 4] }} activeDot={{ r: 8 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ))}

              {/* Risk Reduction */}
              {plan.outcome_predictions?.risk_reduction && (
                <div className="outcome-grid">
                  <div className="outcome-item">
                    <h4>🫀 Risk Reduction</h4>
                    {Object.entries(plan.outcome_predictions.risk_reduction).map(([k, v]) => (
                      <div key={k} className="risk-item">
                        <span className="risk-label">{k.replace(/_/g, ' ')}</span>
                        <span className="risk-value">{v}</span>
                      </div>
                    ))}
                  </div>
                  {plan.outcome_predictions?.quality_of_life && (
                    <div className="outcome-item">
                      <h4>🌟 Quality of Life</h4>
                      {Object.entries(plan.outcome_predictions.quality_of_life).map(([k, v]) => (
                        <div key={k} className="risk-item">
                          <span className="risk-label">{k.replace(/_/g, ' ')}</span>
                          <span className="risk-value">{v}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ── Patient Guide Tab ──────────────────────────────── */}
          {activeTab === 'patient' && (
            <div className="fade-in">
              <div className="card" style={{ background: 'var(--gradient-primary)', color: 'white', border: 'none', marginBottom: '1.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '15px', marginBottom: '1rem' }}>
                  <div style={{ width: '40px', height: '40px', background: 'rgba(255,255,255,0.2)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem' }}>🤝</div>
                  <h3 style={{ color: 'white', margin: 0 }}>Patient-Friendly Explanation</h3>
                </div>
                <p style={{ opacity: 0.9, lineHeight: '1.6', fontSize: '1.1rem' }}>
                  This guide is designed to help you understand your health journey in clear, simple language.
                </p>
              </div>

              <div className="card" style={{ padding: '2rem', lineHeight: '1.8' }}>
                <div style={{ whiteSpace: 'pre-wrap', color: 'var(--text-primary)', fontSize: '1.1rem' }}>
                  {plan.patient_friendly_summary}
                </div>
                
                <div style={{ marginTop: '2rem', padding: '1.5rem', background: 'rgba(245,158,11,0.05)', border: '1px solid rgba(245,158,11,0.2)', borderRadius: '12px' }}>
                  <h4 style={{ color: '#f59e0b', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    🚩 When to Call Your Doctor
                  </h4>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
                    If you experience any chest pain, severe allergic reaction (swelling of lips/tongue), extreme dizziness, 
                    or symptoms that worry you, please contact your healthcare provider immediately or seek emergency care.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* ── Monitoring Tab ────────────────────────────────── */}
          {activeTab === 'monitoring' && (
            <div className="fade-in">
              <h3 style={{ marginBottom: '1rem' }}>🔬 Monitoring Protocol</h3>
              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Test</th>
                      <th>Frequency</th>
                      <th>Goal / Target</th>
                      <th>Rationale</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(plan.monitoring_protocol || []).map((m, i) => (
                      <tr key={i}>
                        <td style={{ fontWeight: 500 }}>{m.test}</td>
                        <td><span className="badge badge-active">{m.frequency}</span></td>
                        <td style={{ color: 'var(--accent-green)', fontWeight: 600 }}>{m.target_value}</td>
                        <td style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>{m.rationale}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ── References Tab ────────────────────────────────── */}
          {activeTab === 'references' && (
            <div className="fade-in">
              <h3 style={{ marginBottom: '1rem' }}>📚 Evidence & Literature</h3>
              {(plan.literature_references || []).map((ref, i) => (
                <div key={i} className="ref-card">
                  <h4>{ref.title}</h4>
                  <div className="ref-meta">{ref.journal} • {ref.year} • PMID: {ref.pmid}</div>
                  <p>{ref.abstract}</p>
                  {ref.url && ref.url !== '#' && (
                    <a href={ref.url} target="_blank" rel="noopener noreferrer">View on PubMed →</a>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
