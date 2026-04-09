import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createPatient } from '../api/client';
import toast from 'react-hot-toast';

const INITIAL = {
  name: '', age: '', sex: 'Male', weight: '', height: '', blood_type: '',
  chief_complaint: '',
  medical_history: [], current_medications: [], allergies: [], genetic_markers: [],
  lab_results: {},
  lifestyle: { smoking: false, alcohol: 'none', exercise: 'sedentary', diet: 'standard' }
};

const DEMO_PATIENTS = [
  {
    name: 'Rajesh Kumar', age: 52, sex: 'Male', weight: '82', height: '170', blood_type: 'B+',
    chief_complaint: 'Type 2 Diabetes with uncontrolled hypertension',
    medical_history: ['Type 2 Diabetes', 'Hypertension', 'Dyslipidemia'],
    current_medications: ['Metformin 500mg', 'Lisinopril 10mg'],
    allergies: ['Penicillin', 'Sulfa drugs'],
    genetic_markers: ['CYP2D6 Poor Metabolizer', 'MTHFR C677T'],
    lab_results: { HbA1c: 8.9, fasting_glucose: 210, creatinine: 1.1, LDL: 165, HDL: 38, eGFR: 72, BP_systolic: 158, BP_diastolic: 95, potassium: 4.2, ALT: 28 },
    lifestyle: { smoking: false, alcohol: 'moderate', exercise: 'sedentary', diet: 'high-carb' }
  },
  {
    name: 'Priya Sharma', age: 34, sex: 'Female', weight: '58', height: '162', blood_type: 'O+',
    chief_complaint: 'Newly diagnosed hypothyroidism with anxiety',
    medical_history: ['Hypothyroidism', 'Generalized Anxiety Disorder', 'Iron Deficiency Anemia'],
    current_medications: ['Escitalopram 10mg'],
    allergies: ['Ibuprofen'],
    genetic_markers: ['CYP2C19 Intermediate Metabolizer'],
    lab_results: { TSH: 12.5, hemoglobin: 10.2, LDL: 110, HDL: 55, BP_systolic: 118, BP_diastolic: 72, potassium: 3.9 },
    lifestyle: { smoking: false, alcohol: 'none', exercise: 'moderate', diet: 'vegetarian' }
  },
  {
    name: 'Amitabh Patel', age: 68, sex: 'Male', weight: '95', height: '175', blood_type: 'A+',
    chief_complaint: 'Chronic heart failure with atrial fibrillation',
    medical_history: ['Heart Failure (NYHA Class II)', 'Atrial Fibrillation', 'Type 2 Diabetes', 'Chronic Kidney Disease Stage 3'],
    current_medications: ['Warfarin 5mg', 'Metformin 1000mg', 'Aspirin 75mg', 'Atorvastatin 40mg'],
    allergies: ['ACE Inhibitors'],
    genetic_markers: ['HLA-B*5801 Positive'],
    lab_results: { HbA1c: 7.8, eGFR: 42, creatinine: 1.8, LDL: 88, BP_systolic: 142, BP_diastolic: 88, hemoglobin: 11.5, potassium: 5.1, sodium: 136, WBC: 7200 },
    lifestyle: { smoking: false, alcohol: 'none', exercise: 'limited', diet: 'low-sodium' }
  }
];

export default function PatientForm() {
  const [form, setForm] = useState(INITIAL);
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [tagInputs, setTagInputs] = useState({ medical_history: '', current_medications: '', allergies: '', genetic_markers: '' });
  const navigate = useNavigate();

  const steps = ['Demographics', 'Medical History', 'Lab Results', 'Genetics & Lifestyle'];

  const updateField = (field, value) => setForm(prev => ({ ...prev, [field]: value }));
  const updateLab = (key, value) => setForm(prev => ({
    ...prev, lab_results: { ...prev.lab_results, [key]: value === '' ? undefined : parseFloat(value) }
  }));
  const updateLifestyle = (key, value) => setForm(prev => ({
    ...prev, lifestyle: { ...prev.lifestyle, [key]: value }
  }));

  const addTag = (field, value) => {
    if (value.trim() && !form[field].includes(value.trim())) {
      setForm(prev => ({ ...prev, [field]: [...prev[field], value.trim()] }));
      setTagInputs(prev => ({ ...prev, [field]: '' }));
    }
  };

  const removeTag = (field, idx) => {
    setForm(prev => ({ ...prev, [field]: prev[field].filter((_, i) => i !== idx) }));
  };

  const handleTagKeyDown = (field, e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTag(field, tagInputs[field]);
    }
  };

  const loadDemo = (demo) => {
    setForm(demo);
    toast.success(`Loaded: ${demo.name}`);
  };

  const handleSubmit = async () => {
    if (!form.name || !form.age || !form.chief_complaint) {
      toast.error('Please fill in Name, Age, and Chief Complaint');
      return;
    }
    setSaving(true);
    try {
      const payload = { ...form, age: parseInt(form.age) };
      const res = await createPatient(payload);
      toast.success('Patient created! Generating treatment plan...');
      navigate(`/plan/${res.data.id}`);
    } catch (err) {
      toast.error('Failed to save patient');
    } finally {
      setSaving(false);
    }
  };

  const TagInput = ({ field, placeholder }) => (
    <div className="tag-input-wrapper" onClick={e => e.currentTarget.querySelector('input')?.focus()}>
      {form[field].map((tag, i) => (
        <span key={i} className="tag">{tag}<button onClick={() => removeTag(field, i)}>×</button></span>
      ))}
      <input
        value={tagInputs[field]}
        onChange={e => setTagInputs(prev => ({ ...prev, [field]: e.target.value }))}
        onKeyDown={e => handleTagKeyDown(field, e)}
        placeholder={form[field].length === 0 ? placeholder : 'Add more...'}
      />
    </div>
  );

  return (
    <div className="fade-in">
      <div className="page-header">
        <h2>🩺 New Patient Intake</h2>
        <p>Enter patient details for personalized AI treatment planning</p>
      </div>

      {/* Demo patients */}
      <div className="card" style={{ marginBottom: '1.5rem', padding: '1rem 1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 500 }}>
            ⚡ Quick Load Demo Patient:
          </span>
          {DEMO_PATIENTS.map((d, i) => (
            <button key={i} className="btn btn-outline btn-sm" onClick={() => loadDemo(d)}>
              {d.name}
            </button>
          ))}
        </div>
      </div>

      {/* Step indicators */}
      <div className="form-steps">
        {steps.map((s, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }} onClick={() => setStep(i)}>
            <div className={`step-dot ${i === step ? 'active' : i < step ? 'completed' : ''}`}></div>
            <span style={{ fontSize: '0.75rem', color: i === step ? 'var(--accent-primary)' : 'var(--text-muted)' }}>{s}</span>
            {i < steps.length - 1 && <div style={{ width: '30px', height: '1px', background: 'var(--border-color)' }}></div>}
          </div>
        ))}
      </div>

      {/* ── Step 0: Demographics ──────────────────────────────── */}
      {step === 0 && (
        <div className="form-section fade-in">
          <h3>👤 Patient Demographics</h3>
          <div className="form-row">
            <div className="form-group">
              <label>Full Name *</label>
              <input value={form.name} onChange={e => updateField('name', e.target.value)} placeholder="e.g. Rajesh Kumar" />
            </div>
            <div className="form-group">
              <label>Age *</label>
              <input type="number" value={form.age} onChange={e => updateField('age', e.target.value)} placeholder="e.g. 52" />
            </div>
            <div className="form-group">
              <label>Sex</label>
              <select value={form.sex} onChange={e => updateField('sex', e.target.value)}>
                <option>Male</option><option>Female</option><option>Other</option>
              </select>
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Weight (kg)</label>
              <input value={form.weight} onChange={e => updateField('weight', e.target.value)} placeholder="e.g. 75" />
            </div>
            <div className="form-group">
              <label>Height (cm)</label>
              <input value={form.height} onChange={e => updateField('height', e.target.value)} placeholder="e.g. 170" />
            </div>
            <div className="form-group">
              <label>Blood Type</label>
              <select value={form.blood_type} onChange={e => updateField('blood_type', e.target.value)}>
                <option value="">Select</option>
                <option>A+</option><option>A-</option><option>B+</option><option>B-</option>
                <option>O+</option><option>O-</option><option>AB+</option><option>AB-</option>
              </select>
            </div>
          </div>
          <div className="form-group">
            <label>Chief Complaint *</label>
            <textarea value={form.chief_complaint} onChange={e => updateField('chief_complaint', e.target.value)}
              placeholder="e.g. Type 2 Diabetes with uncontrolled hypertension, experiencing frequent headaches and polyuria" rows={3} />
          </div>
        </div>
      )}

      {/* ── Step 1: Medical History & Medications ─────────────── */}
      {step === 1 && (
        <div className="form-section fade-in">
          <h3>📋 Medical History</h3>
          <div className="form-group">
            <label>Conditions (press Enter to add)</label>
            <TagInput field="medical_history" placeholder="e.g. Type 2 Diabetes, Hypertension, Asthma" />
          </div>
          <div className="form-group">
            <label>Current Medications (press Enter to add)</label>
            <TagInput field="current_medications" placeholder="e.g. Metformin 500mg, Lisinopril 10mg" />
          </div>
          <div className="form-group">
            <label>Allergies (press Enter to add)</label>
            <TagInput field="allergies" placeholder="e.g. Penicillin, Sulfa drugs, Ibuprofen" />
          </div>
        </div>
      )}

      {/* ── Step 2: Lab Results ───────────────────────────────── */}
      {step === 2 && (
        <div className="form-section fade-in">
          <h3>🔬 Lab Results</h3>
          <div className="form-row">
            {[
              ['HbA1c', '% (e.g. 8.9)'], ['fasting_glucose', 'mg/dL (e.g. 210)'],
              ['creatinine', 'mg/dL (e.g. 1.1)'], ['eGFR', 'mL/min (e.g. 72)'],
              ['LDL', 'mg/dL (e.g. 145)'], ['HDL', 'mg/dL (e.g. 45)'],
              ['BP_systolic', 'mmHg (e.g. 150)'], ['BP_diastolic', 'mmHg (e.g. 92)'],
              ['ALT', 'U/L (e.g. 28)'], ['AST', 'U/L (e.g. 22)'],
              ['TSH', 'mIU/L (e.g. 2.5)'], ['hemoglobin', 'g/dL (e.g. 14)'],
              ['potassium', 'mEq/L (e.g. 4.2)'], ['sodium', 'mEq/L (e.g. 140)'],
            ].map(([key, ph]) => (
              <div className="form-group" key={key}>
                <label>{key}</label>
                <input type="number" step="0.1" value={form.lab_results[key] ?? ''} onChange={e => updateLab(key, e.target.value)} placeholder={ph} />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Step 3: Genetics & Lifestyle ──────────────────────── */}
      {step === 3 && (
        <div className="form-section fade-in">
          <h3>🧬 Genetic Markers</h3>
          <div className="form-group">
            <label>Pharmacogenomic Markers (press Enter to add)</label>
            <TagInput field="genetic_markers" placeholder="e.g. CYP2D6 Poor Metabolizer, MTHFR C677T" />
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '1.5rem' }}>
            {['CYP2D6 Poor Metabolizer', 'CYP2C19 Intermediate Metabolizer', 'MTHFR C677T', 'HLA-B*5801 Positive', 'BRCA1 Mutation', 'Factor V Leiden'].map(m => (
              <button key={m} className="btn btn-outline btn-sm"
                onClick={() => !form.genetic_markers.includes(m) && setForm(prev => ({ ...prev, genetic_markers: [...prev.genetic_markers, m] }))}>
                + {m}
              </button>
            ))}
          </div>

          <h3 style={{ marginTop: '1.5rem' }}>🏃 Lifestyle</h3>
          <div className="form-row">
            <div className="form-group">
              <label>Smoking</label>
              <select value={form.lifestyle.smoking ? 'yes' : 'no'} onChange={e => updateLifestyle('smoking', e.target.value === 'yes')}>
                <option value="no">Non-smoker</option><option value="yes">Current smoker</option>
              </select>
            </div>
            <div className="form-group">
              <label>Alcohol</label>
              <select value={form.lifestyle.alcohol} onChange={e => updateLifestyle('alcohol', e.target.value)}>
                <option value="none">None</option><option value="occasional">Occasional</option>
                <option value="moderate">Moderate</option><option value="heavy">Heavy</option>
              </select>
            </div>
            <div className="form-group">
              <label>Exercise</label>
              <select value={form.lifestyle.exercise} onChange={e => updateLifestyle('exercise', e.target.value)}>
                <option value="sedentary">Sedentary</option><option value="light">Light</option>
                <option value="moderate">Moderate</option><option value="active">Active</option>
              </select>
            </div>
            <div className="form-group">
              <label>Diet</label>
              <select value={form.lifestyle.diet} onChange={e => updateLifestyle('diet', e.target.value)}>
                <option value="standard">Standard</option><option value="vegetarian">Vegetarian</option>
                <option value="vegan">Vegan</option><option value="low-carb">Low-carb</option>
                <option value="high-carb">High-carb</option><option value="low-sodium">Low-sodium</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* ── Navigation ────────────────────────────────────────── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '1.5rem' }}>
        <button className="btn btn-outline" onClick={() => setStep(s => Math.max(0, s - 1))} disabled={step === 0}>
          ← Previous
        </button>
        {step < steps.length - 1 ? (
          <button className="btn btn-primary" onClick={() => setStep(s => s + 1)}>
            Next →
          </button>
        ) : (
          <button className="btn btn-primary btn-lg" onClick={handleSubmit} disabled={saving}>
            {saving ? '⏳ Saving...' : '🧠 Create Patient & Generate Plan'}
          </button>
        )}
      </div>
    </div>
  );
}
