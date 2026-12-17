import React, { useEffect, useMemo, useState } from 'react';
import { Activity, Brain, ClipboardList, HeartPulse, LogOut, Plus, RefreshCw, ShieldCheck, Sparkles, Users } from 'lucide-react';
import { auth, isFirebaseConfigured } from './firebase/config';
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { subscribePatients, subscribePatient, createPatient, addObservation, approveStatus, seedDemoPatients } from './services/patientService';
import { summarizeRecords } from './services/api';
import { demoPatients } from './data/demoPatients';
import PatientCard from './components/PatientCard';
import RecordTimeline from './components/RecordTimeline';
import StatusBadge from './components/StatusBadge';
import ClinicianApproval from './components/ClinicianApproval';

const categories = ['cancer','heart','brain / neurology','liver','kidney','diabetes','fracture','other'];
function Login({ onLogin }) {
  const [email,setEmail] = useState(''); const [password,setPassword] = useState(''); const [error,setError] = useState('');
  return <div className="login-wrap"><div className="login-card"><div className="brand-mark"><Activity /></div>
    <h1>ClinicalCare AI</h1><p className="muted">Synthetic-data clinical record monitoring prototype</p>
    {!isFirebaseConfigured && <p className="error">Firebase is not configured yet. Add the frontend environment values, then restart Vite.</p>}
    <form onSubmit={async e => {e.preventDefault();setError('');try{await onLogin(email,password)}catch(err){setError(err.message)}}}>
      <label>Email<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required /></label>
      <label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} required /></label>
      {error && <p className="error">{error}</p>}<button className="primary full">Sign in</button>
    </form>
    <small className="muted">Create a test user in Firebase Authentication first.</small>
  </div></div>;
}
function App() {
  const [user,setUser] = useState(undefined);
  const [patients,setPatients] = useState([]);
  const [selectedId,setSelectedId] = useState('');
  const [selected,setSelected] = useState(null);
  const [notice,setNotice] = useState('');
  const [busy,setBusy] = useState(false);
  const [summary,setSummary] = useState('');
  const [showPatientForm,setShowPatientForm] = useState(false);
  const [newPatient,setNewPatient] = useState({id:'',name:'',age:'',category:'fracture',condition:''});
  const [observation,setObservation] = useState({date:new Date().toISOString().slice(0,10),type:'clinician_note',value:'',note:''});

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) { setUser(null); return undefined; }
    return onAuthStateChanged(auth, setUser);
  }, []);
  useEffect(() => {
    if (!user) return;
    return subscribePatients(data => {
      setPatients(data);
      setSelectedId(old => old || data[0]?.id || '');
    }, err => setNotice(err.message));
  }, [user]);
  useEffect(() => {
    if (!user || !selectedId) { setSelected(null); return; }
    return subscribePatient(selectedId, data => { setSelected(data); setSummary(''); }, err => setNotice(err.message));
  }, [user, selectedId]);
  const counts = useMemo(() => ({
    total: patients.length,
    green: patients.filter(p=>p.status?.color==='GREEN').length,
    yellow: patients.filter(p=>p.status?.color==='YELLOW').length,
    red: patients.filter(p=>p.status?.color==='RED').length
  }), [patients]);

  if (user === undefined) return <div className="loading">Connecting to Firebase…</div>;
  if (!user) return <Login onLogin={(email,password)=>{
    if (!isFirebaseConfigured || !auth) throw new Error('Firebase is not configured.');
    return signInWithEmailAndPassword(auth,email,password);
  }} />;

  async function run(action) {
    setBusy(true); setNotice('');
    try { await action(); }
    catch (err) { setNotice(err.message || 'Something went wrong'); }
    finally { setBusy(false); }
  }
  async function addPatient(e) {
    e.preventDefault();
    await run(async () => {
      const id = newPatient.id.trim().toUpperCase();
      if (!id || !newPatient.name.trim()) throw new Error('Patient ID and name are required.');
      await createPatient({
        ...newPatient, id, age: Number(newPatient.age) || null,
        observations: [], status: null,
        summary: 'Synthetic/demo record. No medical diagnosis is provided.'
      });
      setSelectedId(id); setShowPatientForm(false);
      setNewPatient({id:'',name:'',age:'',category:'fracture',condition:''});
      setNotice('Patient record created.');
    });
  }
  async function addRecord(e) {
    e.preventDefault();
    if (!selected) return;
    await run(async () => {
      await addObservation(selected.id, observation);
      setObservation({...observation,value:'',note:''});
      setNotice('Record added. Realtime view will refresh automatically.');
    });
  }
  async function saveStatus(color, reason) {
    if (!selected) return;
    await run(async () => {
      await approveStatus(selected.id, color, reason, user);
      setNotice('Clinician-selected workflow status saved.');
    });
  }
  async function getSummary() {
    if (!selected) return;
    await run(async () => setSummary(await summarizeRecords(selected)));
  }

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><Activity /></div><div><b>ClinicalCare AI</b><small>Clinical record workspace</small></div></div>
      <div className="nav-label">WORKSPACE</div>
      <div className="nav-item active"><Activity size={17}/> Patient overview</div>
      <div className="nav-item"><ClipboardList size={17}/> Record history</div>
      <div className="nav-item"><ShieldCheck size={17}/> Clinician review</div>
      <div className="sidebar-bottom"><div className="user-mini"><div className="avatar">{user.email?.[0]?.toUpperCase()}</div><div><b>{user.email}</b><small>Signed-in demo user</small></div></div>
        {isFirebaseConfigured && <button className="logout" onClick={()=>signOut(auth)}><LogOut size={16}/> Sign out</button>}</div>
    </aside>
    <main className="main-content">
      <header className="topbar"><div><span className="eyebrow">CLINICAL MONITORING / OVERVIEW</span><h1>Patient dashboard</h1></div>
        <div className="top-actions"><span className="live"><i/> Realtime connected</span><button className="secondary" onClick={()=>run(()=>seedDemoPatients(demoPatients))}><RefreshCw size={15}/> Load synthetic demo patients</button></div>
      </header>
      <div className="safety-banner"><ShieldCheck size={18}/><span><b>Educational prototype only.</b> Not for diagnosis, treatment decisions, or real patient data. Status labels require clinician review and approval.</span></div>
      {notice && <div className="notice" role="status">{notice}<button onClick={()=>setNotice('')}>×</button></div>}
      <section className="stats-grid">
        <Stat icon={<Users/>} label="Demo patients" value={counts.total}/>
        <Stat icon={<span className="dot green-dot"/>} label="Clinician approved GREEN" value={counts.green}/>
        <Stat icon={<span className="dot yellow-dot"/>} label="Clinician approved YELLOW" value={counts.yellow}/>
        <Stat icon={<span className="dot red-dot"/>} label="Clinician approved RED" value={counts.red}/>
      </section>
      <div className="content-grid">
        <section className="panel patients-panel">
          <div className="panel-heading"><div><h2>Patient records</h2><p className="muted">Select a synthetic patient to inspect history.</p></div>
            <button className="primary small-btn" onClick={()=>setShowPatientForm(v=>!v)}><Plus size={15}/> Add patient</button></div>
          {showPatientForm && <form className="mini-form" onSubmit={addPatient}>
            <input placeholder="Patient ID e.g. DEMO-2001" value={newPatient.id} onChange={e=>setNewPatient({...newPatient,id:e.target.value})} required/>
            <input placeholder="Fictional patient name" value={newPatient.name} onChange={e=>setNewPatient({...newPatient,name:e.target.value})} required/>
            <input type="number" min="0" max="120" placeholder="Age" value={newPatient.age} onChange={e=>setNewPatient({...newPatient,age:e.target.value})}/>
            <select value={newPatient.category} onChange={e=>setNewPatient({...newPatient,category:e.target.value})}>{categories.map(c=><option key={c}>{c}</option>)}</select>
            <input placeholder="Condition label (not a diagnosis)" value={newPatient.condition} onChange={e=>setNewPatient({...newPatient,condition:e.target.value})}/>
            <button className="primary" disabled={busy}>Save synthetic patient</button>
          </form>}
          <div className="patient-list">{patients.map(p=><PatientCard key={p.id} patient={p} selected={p.id===selectedId} onClick={()=>setSelectedId(p.id)}/>)}
            {!patients.length && <div className="empty"><Users size={28}/><b>No patient records yet</b><span>Load the synthetic demo records to get started.</span></div>}
          </div>
        </section>
        <section className="panel detail-panel">
          {!selected ? <div className="empty"><ClipboardList size={30}/><b>Select a patient</b><span>Patient history and review details appear here.</span></div> :
          <>
            <div className="detail-header"><div><span className="eyebrow">PATIENT RECORD · {selected.id}</span><h2>{selected.name}</h2><p className="muted">{selected.age ? `${selected.age} years · ` : ''}{selected.category} · {selected.condition}</p></div><StatusBadge status={selected.status}/></div>
            <div className="status-explain"><b>Current workflow status</b><p>{selected.status?.reason || 'No clinician-approved status recorded yet.'}</p>
              <small className="muted">{selected.status?.approvedAt ? `Reviewed ${new Date(selected.status.approvedAt).toLocaleString()} · Approver UID: ${selected.status.approvedBy}` : 'Pending clinician review'}</small>
            </div>
            <div className="section-title"><h3>Historical record timeline</h3><span>{selected.observations?.length || 0} entries</span></div>
            <RecordTimeline observations={selected.observations}/>
            <form className="record-form" onSubmit={addRecord}>
              <h3><Plus size={16}/> Add current observation</h3>
              <div className="form-row"><label>Date<input type="date" value={observation.date} onChange={e=>setObservation({...observation,date:e.target.value})} required/></label>
                <label>Record type<select value={observation.type} onChange={e=>setObservation({...observation,type:e.target.value})}><option value="clinician_note">Clinician note</option><option value="mobility">Mobility assessment</option><option value="report">Report summary</option><option value="lab_trend">Lab trend note</option><option value="imaging">Imaging report note</option><option value="symptom">Patient-reported symptom</option></select></label></div>
              <label>Observation<input value={observation.value} onChange={e=>setObservation({...observation,value:e.target.value})} placeholder="Enter synthetic observation" required/></label>
              <label>Additional context<textarea value={observation.note} onChange={e=>setObservation({...observation,note:e.target.value})} placeholder="Optional context / source report reference"/></label>
              <button className="primary" disabled={busy || !observation.value.trim()}>Save record</button>
            </form>
            <div className="ai-card"><div className="ai-title"><div className="ai-icon"><Sparkles size={18}/></div><div><h3>AI-assisted record summary</h3><p className="muted">Gemini summarizes supplied notes; it does not diagnose or set status.</p></div></div>
              <button className="secondary" onClick={getSummary} disabled={busy || !(selected.observations?.length)}>Generate summary</button>
              {summary && <div className="summary-output"><b>Draft summary — clinician review required</b><p>{summary}</p></div>}
            </div>
            <div className="approval-card"><div className="ai-title"><div className="approval-icon"><ShieldCheck size={18}/></div><div><h3>Clinician approval</h3><p className="muted">Select a workflow label based on institutional protocol and clinical assessment.</p></div></div>
              <ClinicianApproval onApprove={saveStatus} busy={busy}/>
            </div>
          </>}
        </section>
      </div>
      <footer>ClinicalCare AI · Student prototype · Synthetic records only · Not a medical device</footer>
    </main>
  </div>;
}
function Stat({icon,label,value}) { return <div className="stat-card"><div className="stat-icon">{icon}</div><div><strong>{value}</strong><span>{label}</span></div></div>; }
export default App;
