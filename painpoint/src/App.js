import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
  MessageSquare, LayoutGrid, FileText, Plus, X, ChevronDown,
  Search, Settings, GripVertical, Copy, Check, AlertCircle, ScatterChart as ScatterChartIcon,
  Command
} from 'lucide-react';
import {
  ScatterChart, Scatter, XAxis, YAxis, Tooltip as RechartsTooltip,
  ResponsiveContainer, Cell
} from 'recharts';

// ─── UUID generator ───
const uuid = () => crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
  const r = Math.random() * 16 | 0;
  return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
});

// ─── Constants ───
const SEVERITY_COLORS = { high: '#E5484D', medium: '#F5A623', low: '#46A758' };
const STATUSES = ['new', 'validated', 'clustered', 'briefed', 'shipped'];
const STATUS_LABELS = { new: 'New', validated: 'Validated', clustered: 'Clustered', briefed: 'Briefed', shipped: 'Shipped' };
const SEGMENTS = ['Enterprise', 'Mid-Market', 'SMB'];

// ─── Storage Layer ───
const storage = {
  async load() {
    try {
      if (window.storage) {
        const result = await window.storage.get('painpoint-data');
        return result ? JSON.parse(result.value) : null;
      }
      const raw = localStorage.getItem('painpoint-data');
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  },
  async save(data) {
    try {
      const json = JSON.stringify(data);
      if (window.storage) {
        await window.storage.set('painpoint-data', json);
      } else {
        localStorage.setItem('painpoint-data', json);
      }
    } catch (e) { console.error('Save error:', e); }
  },
  async clear() {
    try {
      if (window.storage) { await window.storage.set('painpoint-data', ''); }
      else { localStorage.removeItem('painpoint-data'); }
    } catch {}
  }
};

// ─── Sample Data ───
function createSampleData() {
  const now = new Date();
  const daysAgo = (d) => new Date(now - d * 86400000).toISOString();

  const painPoints = [
    { id: uuid(), text: 'Capital call notices are sent as PDFs via email and there\'s no way to track which LPs have actually acknowledged receipt', customerName: 'Meridian Capital Partners', customerSegment: 'Enterprise', arr: 2400, submitterName: 'Sarah Chen', submitterRole: 'PM', sourceType: 'transcript', sourceText: 'Q4 call transcript...', severity: 'high', status: 'new', clusterId: null, createdAt: daysAgo(1) },
    { id: uuid(), text: 'The quarterly reporting process takes 3 weeks because data has to be manually pulled from 4 different systems', customerName: 'Meridian Capital Partners', customerSegment: 'Enterprise', arr: 2400, submitterName: 'Sarah Chen', submitterRole: 'PM', sourceType: 'transcript', sourceText: 'Q4 call transcript...', severity: 'high', status: 'new', clusterId: null, createdAt: daysAgo(2) },
    { id: uuid(), text: 'LP onboarding requires filling out the same KYC information multiple times across different fund subscriptions', customerName: 'Northstar Private Equity', customerSegment: 'Enterprise', arr: 1800, submitterName: 'James Wilson', submitterRole: 'CS', sourceType: 'call_notes', sourceText: 'Client check-in notes...', severity: 'medium', status: 'new', clusterId: null, createdAt: daysAgo(3) },
    { id: uuid(), text: 'There\'s no centralised view of investor commitments across funds — the IR team maintains separate spreadsheets per fund', customerName: 'Northstar Private Equity', customerSegment: 'Enterprise', arr: 1800, submitterName: 'James Wilson', submitterRole: 'CS', sourceType: 'call_notes', sourceText: 'Client check-in notes...', severity: 'medium', status: 'validated', clusterId: null, createdAt: daysAgo(5) },
    { id: uuid(), text: 'Distribution waterfall calculations are done in Excel and take days to verify before sending to investors', customerName: 'Atlas Infrastructure Group', customerSegment: 'Mid-Market', arr: 680, submitterName: 'Emily Rodriguez', submitterRole: 'PM', sourceType: 'transcript', sourceText: 'Product feedback call...', severity: 'high', status: 'validated', clusterId: null, createdAt: daysAgo(6) },
    { id: uuid(), text: 'Compliance team can\'t generate audit-ready reports without manually compiling data from three different platforms', customerName: 'Atlas Infrastructure Group', customerSegment: 'Mid-Market', arr: 680, submitterName: 'Emily Rodriguez', submitterRole: 'PM', sourceType: 'transcript', sourceText: 'Product feedback call...', severity: 'high', status: 'clustered', clusterId: null, createdAt: daysAgo(8) },
    { id: uuid(), text: 'Fund performance dashboards only refresh monthly — clients want near real-time NAV updates', customerName: 'Beacon Credit Fund', customerSegment: 'SMB', arr: 240, submitterName: 'Marcus Lee', submitterRole: 'CS', sourceType: 'call_notes', sourceText: 'Quarterly review notes...', severity: 'medium', status: 'clustered', clusterId: null, createdAt: daysAgo(10) },
    { id: uuid(), text: 'Investor portal doesn\'t support multi-currency views — LPs in Europe see everything in USD only', customerName: 'Meridian Capital Partners', customerSegment: 'Enterprise', arr: 2400, submitterName: 'Sarah Chen', submitterRole: 'PM', sourceType: 'transcript', sourceText: 'Feature request discussion...', severity: 'medium', status: 'clustered', clusterId: null, createdAt: daysAgo(12) },
    { id: uuid(), text: 'Document management is fragmented — subscription docs, side letters, and amendments live in different systems', customerName: 'Northstar Private Equity', customerSegment: 'Enterprise', arr: 1800, submitterName: 'Alex Thompson', submitterRole: 'CS', sourceType: 'call_notes', sourceText: 'Onboarding feedback...', severity: 'low', status: 'briefed', clusterId: null, createdAt: daysAgo(14) },
    { id: uuid(), text: 'Cash flow forecasting requires exporting data to Excel — no built-in projection tools', customerName: 'Beacon Credit Fund', customerSegment: 'SMB', arr: 240, submitterName: 'Marcus Lee', submitterRole: 'PM', sourceType: 'call_notes', sourceText: 'Product roadmap discussion...', severity: 'low', status: 'shipped', clusterId: null, createdAt: daysAgo(20) },
  ];

  const clusters = [
    { id: uuid(), name: 'LP Communication & Notices', description: 'Pain points related to investor communications, capital call notices, and distribution notices', painPointIds: [], createdAt: daysAgo(7) },
    { id: uuid(), name: 'Reporting & Data Aggregation', description: 'Issues with quarterly reporting, data silos, and manual data reconciliation across systems', painPointIds: [], createdAt: daysAgo(7) },
    { id: uuid(), name: 'Investor Onboarding & KYC', description: 'Friction in LP onboarding, subscription documents, and repeated KYC/AML processes', painPointIds: [], createdAt: daysAgo(7) },
    { id: uuid(), name: 'Portfolio Analytics & Calculations', description: 'Challenges with waterfall calculations, NAV computations, and performance reporting', painPointIds: [], createdAt: daysAgo(7) },
  ];

  // Assign clustered/briefed/shipped pain points to clusters
  painPoints[5].clusterId = clusters[1].id; // Reporting
  painPoints[6].clusterId = clusters[1].id; // Reporting
  painPoints[7].clusterId = clusters[0].id; // LP Communication
  painPoints[8].clusterId = clusters[2].id; // Onboarding
  painPoints[9].clusterId = clusters[3].id; // Analytics

  clusters[0].painPointIds = [painPoints[7].id];
  clusters[1].painPointIds = [painPoints[5].id, painPoints[6].id];
  clusters[2].painPointIds = [painPoints[8].id];
  clusters[3].painPointIds = [painPoints[9].id];

  const briefs = [{
    id: uuid(),
    clusterId: clusters[1].id,
    clusterName: 'Reporting & Data Aggregation',
    summary: 'Asset managers are spending 2–3 weeks per quarter manually aggregating data across fund admin platforms, custodians, and internal systems to produce investor reports. The lack of a unified data layer means IR teams resort to spreadsheet-based workflows that are error-prone and don\'t scale as fund count grows. Multiple GPs cited this as the primary bottleneck preventing them from launching new fund products.',
    customerQuotes: [
      'The quarterly reporting process takes 3 weeks because data has to be manually pulled from 4 different systems',
      'Compliance team can\'t generate audit-ready reports without manually compiling data from three different platforms',
      'Fund performance dashboards only refresh monthly — clients want near real-time NAV updates',
    ],
    userStories: [
      { story: 'As an IR manager, I want a single dashboard showing consolidated fund performance across all vehicles, so that I can generate quarterly reports without manually merging data from multiple sources', acceptance: ['Dashboard pulls data from at least 3 connected source systems', 'Quarterly report template auto-populates with latest data', 'Export to PDF and Excel supported'] },
      { story: 'As a fund controller, I want automated data reconciliation between our fund admin and internal records, so that I can identify discrepancies before they reach investor reports', acceptance: ['Daily automated reconciliation runs', 'Discrepancies flagged with severity level', 'Audit trail of all reconciliation actions'] },
    ],
    affectedSegments: [
      { segment: 'Enterprise', customerCount: 1, totalArr: 2400 },
      { segment: 'Mid-Market', customerCount: 1, totalArr: 680 },
      { segment: 'SMB', customerCount: 1, totalArr: 240 },
    ],
    sources: [
      { customerName: 'Atlas Infrastructure Group', date: painPoints[5].createdAt, submitter: 'Emily Rodriguez', text: painPoints[5].text },
      { customerName: 'Beacon Credit Fund', date: painPoints[6].createdAt, submitter: 'Marcus Lee', text: painPoints[6].text },
    ],
    createdAt: new Date(Date.now() - 5 * 86400000).toISOString(),
  }];

  return { painPoints, clusters, briefs };
}

// ─── Mock AI Functions ───
function mockExtractPainPoints() {
  return [
    { text: "Capital call notices are sent as PDFs via email and there's no way to track which LPs have actually acknowledged receipt", severity: 'high' },
    { text: "The quarterly reporting process takes 3 weeks because data has to be manually pulled from 4 different systems", severity: 'high' },
    { text: "LP onboarding requires filling out the same KYC information multiple times across different fund subscriptions", severity: 'medium' },
    { text: "There's no centralised view of investor commitments across funds — the IR team maintains separate spreadsheets per fund", severity: 'medium' },
    { text: "Distribution waterfall calculations are done in Excel and take days to verify before sending to investors", severity: 'high' },
  ];
}

function mockAutoCluster() {
  return [
    { name: 'LP Communication & Notices', description: 'Pain points related to investor communications, capital call notices, and distribution notices' },
    { name: 'Reporting & Data Aggregation', description: 'Issues with quarterly reporting, data silos, and manual data reconciliation across systems' },
    { name: 'Investor Onboarding & KYC', description: 'Friction in LP onboarding, subscription documents, and repeated KYC/AML processes' },
    { name: 'Portfolio Analytics & Calculations', description: 'Challenges with waterfall calculations, NAV computations, and performance reporting' },
  ];
}

// ─── Styles ───
const styles = {
  sidebar: {
    width: 52, minHeight: '100%', background: '#FFFFFF', borderRight: '1px solid rgba(0,0,0,0.06)',
    display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 16, gap: 8, flexShrink: 0,
  },
  sidebarIcon: (active) => ({
    width: 36, height: 36, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
    cursor: 'pointer', transition: 'all 120ms ease', color: active ? '#0A0A0A' : '#6B6B6B',
    background: active ? 'rgba(0,0,0,0.05)' : 'transparent',
  }),
  topBar: {
    height: 56, background: '#FFFFFF', borderBottom: '1px solid rgba(0,0,0,0.06)',
    display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 24px', flexShrink: 0,
  },
  appName: { fontSize: 15, fontWeight: 600, color: '#0A0A0A', letterSpacing: '-0.025em' },
  card: {
    background: '#FFFFFF', borderRadius: 10, padding: '16px 20px',
    boxShadow: '0 0 0 1px rgba(0,0,0,0.03), 0 1px 2px rgba(0,0,0,0.04)',
    transition: 'all 120ms ease', cursor: 'pointer',
  },
  cardHover: {
    boxShadow: '0 0 0 1px rgba(0,0,0,0.06), 0 4px 12px rgba(0,0,0,0.06)',
    transform: 'translateY(-1px)',
  },
  btnPrimary: {
    background: '#171717', color: '#fff', border: 'none', borderRadius: 7, fontSize: 13,
    fontWeight: 500, padding: '8px 16px', cursor: 'pointer', transition: 'all 120ms ease',
    display: 'flex', alignItems: 'center', gap: 6,
  },
  btnSecondary: {
    background: 'transparent', color: '#171717', border: '1px solid rgba(0,0,0,0.1)',
    borderRadius: 7, fontSize: 13, fontWeight: 500, padding: '8px 16px', cursor: 'pointer',
    transition: 'all 120ms ease',
  },
  btnGhost: {
    background: 'transparent', color: '#6B6B6B', border: 'none', borderRadius: 7,
    fontSize: 13, fontWeight: 500, padding: '8px 16px', cursor: 'pointer', transition: 'all 120ms ease',
  },
  input: {
    width: '100%', border: '1px solid rgba(0,0,0,0.1)', borderRadius: 8,
    padding: '10px 12px', fontSize: 14, outline: 'none', fontFamily: 'inherit',
    transition: 'all 120ms ease',
  },
  textarea: {
    width: '100%', border: '1px solid rgba(0,0,0,0.1)', borderRadius: 8,
    padding: '10px 12px', fontSize: 14, outline: 'none', fontFamily: 'inherit',
    minHeight: 120, resize: 'vertical', transition: 'all 120ms ease',
  },
  label: { fontSize: 12, fontWeight: 500, color: '#6B6B6B', marginBottom: 6, display: 'block' },
  select: {
    border: '1px solid rgba(0,0,0,0.1)', borderRadius: 8, padding: '10px 12px',
    fontSize: 14, outline: 'none', fontFamily: 'inherit', background: '#fff', cursor: 'pointer',
    appearance: 'none', backgroundImage: 'url("data:image/svg+xml,%3Csvg width=\'10\' height=\'6\' viewBox=\'0 0 10 6\' fill=\'none\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cpath d=\'M1 1L5 5L9 1\' stroke=\'%236B6B6B\' stroke-width=\'1.5\' stroke-linecap=\'round\' stroke-linejoin=\'round\'/%3E%3C/svg%3E")',
    backgroundRepeat: 'no-repeat', backgroundPosition: 'right 12px center', paddingRight: 32,
  },
};

// ─── Time Ago ───
function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

// ─── Toast Component ───
function Toast({ message, onClose }) {
  useEffect(() => {
    const t = setTimeout(onClose, 3000);
    return () => clearTimeout(t);
  }, [onClose]);
  return (
    <div style={{
      position: 'fixed', bottom: 24, right: 24, background: '#fff', padding: '12px 20px',
      borderRadius: 8, boxShadow: '0 4px 12px rgba(0,0,0,0.1), 0 0 0 1px rgba(0,0,0,0.05)',
      fontSize: 13, color: '#171717', zIndex: 10000, animation: 'slideInToast 200ms ease',
    }}>
      {message}
      <style>{`@keyframes slideInToast { from { transform: translateY(20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }`}</style>
    </div>
  );
}

// ─── Side Panel (Pain Point Detail) ───
function SidePanel({ painPoint, clusters, onClose, onUpdate, role }) {
  if (!painPoint) return null;
  const cluster = clusters.find(c => c.id === painPoint.clusterId);
  return (
    <>
      <div onClick={onClose} style={{
        position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.2)', backdropFilter: 'blur(2px)',
        zIndex: 1000,
      }} />
      <div style={{
        position: 'fixed', right: 0, top: 0, bottom: 0, width: 440, background: '#fff',
        zIndex: 1001, padding: 32, overflowY: 'auto',
        animation: 'slideInPanel 200ms cubic-bezier(0.16,1,0.3,1)',
      }}>
        <style>{`@keyframes slideInPanel { from { transform: translateX(100%); } to { transform: translateX(0); } }`}</style>
        <button onClick={onClose} style={{ ...styles.btnGhost, position: 'absolute', top: 16, right: 16, padding: 8 }}>
          <X size={18} />
        </button>
        <div style={{ marginBottom: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: SEVERITY_COLORS[painPoint.severity] }} />
            <span style={{ fontSize: 11, fontWeight: 500, color: SEVERITY_COLORS[painPoint.severity], textTransform: 'uppercase' }}>{painPoint.severity}</span>
          </div>
          <p style={{ fontSize: 16, fontWeight: 500, color: '#0A0A0A', lineHeight: 1.5, letterSpacing: '-0.025em' }}>{painPoint.text}</p>
        </div>
        <div style={{ display: 'grid', gap: 16, marginBottom: 24 }}>
          {[
            ['Customer', painPoint.customerName],
            ['Segment', painPoint.customerSegment],
            ['ARR', painPoint.arr ? `$${painPoint.arr}k` : '—'],
            ['Submitter', `${painPoint.submitterName} (${painPoint.submitterRole})`],
            ['Source', painPoint.sourceType === 'transcript' ? 'Transcript' : 'Call Notes'],
            ['Status', STATUS_LABELS[painPoint.status]],
            ['Cluster', cluster ? cluster.name : 'Unassigned'],
            ['Submitted', new Date(painPoint.createdAt).toLocaleDateString()],
          ].map(([label, value]) => (
            <div key={label}>
              <div style={{ fontSize: 11, color: '#737373', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 2 }}>{label}</div>
              <div style={{ fontSize: 14, color: '#171717' }}>{value}</div>
            </div>
          ))}
        </div>
        {role === 'PM' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, borderTop: '1px solid rgba(0,0,0,0.06)', paddingTop: 20 }}>
            <label style={styles.label}>Change Status</label>
            <select value={painPoint.status} onChange={e => onUpdate({ ...painPoint, status: e.target.value })}
              style={{ ...styles.select, width: '100%' }}>
              {STATUSES.map(s => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
            </select>
            <label style={{ ...styles.label, marginTop: 8 }}>Severity</label>
            <select value={painPoint.severity} onChange={e => onUpdate({ ...painPoint, severity: e.target.value })}
              style={{ ...styles.select, width: '100%' }}>
              {['high', 'medium', 'low'].map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
            </select>
            <label style={{ ...styles.label, marginTop: 8 }}>Assign to Cluster</label>
            <select value={painPoint.clusterId || ''} onChange={e => {
              const clusterId = e.target.value || null;
              onUpdate({ ...painPoint, clusterId, status: clusterId ? 'clustered' : painPoint.status });
            }} style={{ ...styles.select, width: '100%' }}>
              <option value="">Unassigned</option>
              {clusters.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
        )}
      </div>
    </>
  );
}

// ─── Submission Modal ───
function SubmissionModal({ onClose, onSubmit, role }) {
  const [mode, setMode] = useState('transcript');
  const [text, setText] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [segment, setSegment] = useState('Enterprise');
  const [arr, setArr] = useState('');
  const [submitterName, setSubmitterName] = useState('');
  const [step, setStep] = useState('input'); // input | review
  const [extracted, setExtracted] = useState([]);
  const [manualPoints, setManualPoints] = useState(['']);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);

  const handleExtract = () => {
    if (!customerName.trim()) return;
    if (mode === 'transcript') {
      setExtracted(mockExtractPainPoints().map(p => ({ ...p, include: true })));
      setStep('review');
    } else {
      const points = manualPoints.filter(p => p.trim());
      if (points.length === 0) return;
      onSubmit(points.map(p => ({
        text: p, severity: 'medium', customerName, customerSegment: segment,
        arr: arr ? Number(arr) : null, submitterName, submitterRole: role,
        sourceType: 'call_notes', sourceText: text, date,
      })));
      onClose();
    }
  };

  const handleConfirm = () => {
    const points = extracted.filter(p => p.include).map(p => ({
      text: p.text, severity: p.severity, customerName, customerSegment: segment,
      arr: arr ? Number(arr) : null, submitterName, submitterRole: role,
      sourceType: 'transcript', sourceText: text, date,
    }));
    onSubmit(points);
    onClose();
  };

  return (
    <>
      <div onClick={onClose} style={{
        position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.2)', backdropFilter: 'blur(2px)', zIndex: 2000,
      }} />
      <div style={{
        position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
        background: '#fff', borderRadius: 12, width: 600, maxHeight: '85vh', overflowY: 'auto',
        boxShadow: '0 24px 48px rgba(0,0,0,0.12)', zIndex: 2001, padding: 32,
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <h2 style={{ fontSize: 18, fontWeight: 500, color: '#0A0A0A', letterSpacing: '-0.025em' }}>New Submission</h2>
          <button onClick={onClose} style={{ ...styles.btnGhost, padding: 8 }}><X size={18} /></button>
        </div>

        {step === 'input' && (
          <>
            {/* Mode switcher */}
            <div style={{ display: 'flex', gap: 0, marginBottom: 24, borderBottom: '1px solid rgba(0,0,0,0.06)' }}>
              {[['transcript', 'Paste Transcript'], ['notes', 'Call Notes']].map(([m, label]) => (
                <button key={m} onClick={() => setMode(m)} style={{
                  ...styles.btnGhost, color: mode === m ? '#0A0A0A' : '#6B6B6B', borderRadius: 0,
                  borderBottom: mode === m ? '2px solid #0A0A0A' : '2px solid transparent', paddingBottom: 10,
                }}>{label}</button>
              ))}
            </div>

            {/* Metadata */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
              <div>
                <label style={styles.label}>Customer Name *</label>
                <input value={customerName} onChange={e => setCustomerName(e.target.value)}
                  style={styles.input} placeholder="e.g. Meridian Capital" />
              </div>
              <div>
                <label style={styles.label}>Segment</label>
                <select value={segment} onChange={e => setSegment(e.target.value)} style={{ ...styles.select, width: '100%' }}>
                  {SEGMENTS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label style={styles.label}>ARR ($k)</label>
                <input value={arr} onChange={e => setArr(e.target.value)} type="number"
                  style={styles.input} placeholder="Optional" />
              </div>
              <div>
                <label style={styles.label}>Your Name</label>
                <input value={submitterName} onChange={e => setSubmitterName(e.target.value)}
                  style={styles.input} placeholder="e.g. Sarah Chen" />
              </div>
              <div>
                <label style={styles.label}>Date</label>
                <input value={date} onChange={e => setDate(e.target.value)} type="date"
                  style={styles.input} />
              </div>
            </div>

            {mode === 'transcript' ? (
              <div style={{ marginBottom: 20 }}>
                <label style={styles.label}>Paste full call transcript</label>
                <textarea value={text} onChange={e => setText(e.target.value)}
                  style={styles.textarea} placeholder="Paste the full transcript here... AI will extract pain points automatically." />
              </div>
            ) : (
              <div style={{ marginBottom: 20 }}>
                <label style={styles.label}>Call Notes</label>
                <textarea value={text} onChange={e => setText(e.target.value)}
                  style={{ ...styles.textarea, minHeight: 80 }} placeholder="Summarised call notes..." />
                <label style={{ ...styles.label, marginTop: 16 }}>Pain Points</label>
                {manualPoints.map((p, i) => (
                  <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                    <input value={p} onChange={e => {
                      const next = [...manualPoints];
                      next[i] = e.target.value;
                      setManualPoints(next);
                    }} style={{ ...styles.input, flex: 1 }} placeholder={`Pain point ${i + 1}`} />
                    {manualPoints.length > 1 && (
                      <button onClick={() => setManualPoints(manualPoints.filter((_, j) => j !== i))}
                        style={{ ...styles.btnGhost, padding: 8 }}><X size={16} /></button>
                    )}
                  </div>
                ))}
                <button onClick={() => setManualPoints([...manualPoints, ''])}
                  style={{ ...styles.btnGhost, fontSize: 12, padding: '4px 0', color: '#6B6B6B' }}>+ Add another</button>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
              <button onClick={onClose} style={styles.btnSecondary}>Cancel</button>
              <button onClick={handleExtract} style={styles.btnPrimary}>
                {mode === 'transcript' ? 'Extract Pain Points' : 'Submit'}
              </button>
            </div>
          </>
        )}

        {step === 'review' && (
          <>
            <p style={{ fontSize: 13, color: '#6B6B6B', marginBottom: 16 }}>
              AI extracted {extracted.length} pain points. Review and edit before confirming.
            </p>
            {extracted.map((p, i) => (
              <div key={i} style={{
                ...styles.card, marginBottom: 12, display: 'flex', gap: 12, alignItems: 'flex-start',
                opacity: p.include ? 1 : 0.4,
              }}>
                <input type="checkbox" checked={p.include} onChange={e => {
                  const next = [...extracted];
                  next[i] = { ...next[i], include: e.target.checked };
                  setExtracted(next);
                }} style={{ marginTop: 4 }} />
                <div style={{ flex: 1 }}>
                  <textarea value={p.text} onChange={e => {
                    const next = [...extracted];
                    next[i] = { ...next[i], text: e.target.value };
                    setExtracted(next);
                  }} style={{ ...styles.textarea, minHeight: 60 }} />
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8 }}>
                    <span style={{ width: 8, height: 8, borderRadius: '50%', background: SEVERITY_COLORS[p.severity] }} />
                    <select value={p.severity} onChange={e => {
                      const next = [...extracted];
                      next[i] = { ...next[i], severity: e.target.value };
                      setExtracted(next);
                    }} style={{ ...styles.select, padding: '4px 28px 4px 8px', fontSize: 12 }}>
                      {['high', 'medium', 'low'].map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                </div>
              </div>
            ))}
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 20 }}>
              <button onClick={() => setStep('input')} style={styles.btnSecondary}>Back</button>
              <button onClick={handleConfirm} style={styles.btnPrimary}>
                Confirm {extracted.filter(p => p.include).length} Pain Points
              </button>
            </div>
          </>
        )}
      </div>
    </>
  );
}

// ─── Kanban Board ───
function KanbanBoard({ painPoints, clusters, onSelectPainPoint, onUpdatePainPoint, role }) {
  const [dragItem, setDragItem] = useState(null);
  const [dragOverCol, setDragOverCol] = useState(null);

  const handleDragStart = (e, pp) => {
    if (role !== 'PM') return;
    setDragItem(pp);
    e.dataTransfer.effectAllowed = 'move';
  };
  const handleDragOver = (e, status) => { e.preventDefault(); setDragOverCol(status); };
  const handleDragLeave = () => setDragOverCol(null);
  const handleDrop = (e, status) => {
    e.preventDefault();
    setDragOverCol(null);
    if (dragItem && dragItem.status !== status) {
      onUpdatePainPoint({ ...dragItem, status });
    }
    setDragItem(null);
  };

  return (
    <div style={{ display: 'flex', gap: 0, height: 'calc(100vh - 160px)', overflowX: 'auto' }}>
      {STATUSES.map((status, i) => {
        const items = painPoints.filter(p => p.status === status);
        return (
          <div key={status} style={{
            flex: '1 0 220px', display: 'flex', flexDirection: 'column',
            borderRight: i < STATUSES.length - 1 ? '1px solid rgba(0,0,0,0.06)' : 'none',
            background: dragOverCol === status ? 'rgba(0,0,0,0.02)' : 'transparent',
            transition: 'background 120ms ease',
          }}
            onDragOver={e => handleDragOver(e, status)}
            onDragLeave={handleDragLeave}
            onDrop={e => handleDrop(e, status)}>
            <div style={{
              padding: '16px 16px 12px', fontSize: 11, fontWeight: 500, color: '#737373',
              textTransform: 'uppercase', letterSpacing: '0.05em',
            }}>
              {STATUS_LABELS[status]} ({items.length})
            </div>
            <div className="kanban-col" style={{ flex: 1, overflowY: 'auto', padding: '0 12px 12px', display: 'flex', flexDirection: 'column', gap: 8 }}>
              {items.map(pp => (
                <KanbanCard key={pp.id} pp={pp} onClick={() => onSelectPainPoint(pp)}
                  onDragStart={e => handleDragStart(e, pp)}
                  isDragging={dragItem?.id === pp.id}
                  draggable={role === 'PM'} />
              ))}
              {items.length === 0 && (
                <div style={{ padding: 20, textAlign: 'center', color: '#A3A3A3', fontSize: 12 }}>
                  No items
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function KanbanCard({ pp, onClick, onDragStart, isDragging, draggable }) {
  const [hover, setHover] = useState(false);
  return (
    <div
      draggable={draggable}
      onDragStart={onDragStart}
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        ...styles.card,
        ...(hover ? styles.cardHover : {}),
        opacity: isDragging ? 0.6 : 1,
        transform: isDragging ? 'scale(0.95)' : hover ? 'translateY(-1px)' : 'none',
        cursor: draggable ? 'grab' : 'pointer',
      }}
    >
      <p style={{
        fontSize: 13, color: '#171717', lineHeight: 1.5, marginBottom: 10,
        display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden',
      }}>{pp.text}</p>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontSize: 12, color: '#6B6B6B' }}>{pp.customerName}</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: SEVERITY_COLORS[pp.severity], flexShrink: 0 }} />
          <span style={{ fontSize: 11, color: '#A3A3A3' }}>{timeAgo(pp.createdAt)}</span>
        </div>
      </div>
    </div>
  );
}

// ─── Cluster Dashboard ───
function ClusterDashboard({ clusters, painPoints, onUpdateCluster, onMergeClusters, onSplitCluster, onGenerateBrief, role, showToast }) {
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [mergeMode, setMergeMode] = useState(false);
  const [mergeSelection, setMergeSelection] = useState([]);

  const startEdit = (c) => {
    if (role !== 'PM') return;
    setEditingId(c.id);
    setEditName(c.name);
  };

  const saveEdit = () => {
    if (editName.trim()) {
      onUpdateCluster(editingId, { name: editName.trim() });
    }
    setEditingId(null);
  };

  const toggleMergeSelect = (id) => {
    setMergeSelection(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const handleMerge = () => {
    if (mergeSelection.length === 2) {
      onMergeClusters(mergeSelection[0], mergeSelection[1]);
      setMergeMode(false);
      setMergeSelection([]);
      showToast('Clusters merged');
    }
  };

  return (
    <div>
      {role === 'PM' && (
        <div style={{ display: 'flex', gap: 12, marginBottom: 24 }}>
          {!mergeMode ? (
            <button onClick={() => setMergeMode(true)} style={styles.btnSecondary}>Merge Clusters</button>
          ) : (
            <>
              <button onClick={handleMerge} disabled={mergeSelection.length !== 2}
                style={{ ...styles.btnPrimary, opacity: mergeSelection.length === 2 ? 1 : 0.4 }}>
                Merge Selected ({mergeSelection.length}/2)
              </button>
              <button onClick={() => { setMergeMode(false); setMergeSelection([]); }} style={styles.btnGhost}>Cancel</button>
            </>
          )}
        </div>
      )}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        {clusters.map(cluster => {
          const clusterPPs = painPoints.filter(p => cluster.painPointIds.includes(p.id));
          const uniqueCustomers = [...new Set(clusterPPs.map(p => p.customerName))];
          const totalArr = clusterPPs.reduce((sum, p) => sum + (p.arr || 0), 0);
          const severityCounts = { high: 0, medium: 0, low: 0 };
          clusterPPs.forEach(p => severityCounts[p.severity]++);
          const total = clusterPPs.length || 1;

          return (
            <ClusterCard
              key={cluster.id}
              cluster={cluster}
              clusterPPs={clusterPPs}
              uniqueCustomers={uniqueCustomers}
              totalArr={totalArr}
              severityCounts={severityCounts}
              total={total}
              editingId={editingId}
              editName={editName}
              setEditName={setEditName}
              startEdit={startEdit}
              saveEdit={saveEdit}
              mergeMode={mergeMode}
              mergeSelection={mergeSelection}
              toggleMergeSelect={toggleMergeSelect}
              role={role}
              onSplitCluster={onSplitCluster}
              onGenerateBrief={onGenerateBrief}
            />
          );
        })}
      </div>
      {clusters.length === 0 && (
        <div style={{ textAlign: 'center', padding: 60 }}>
          <LayoutGrid size={48} color="#D4D4D4" style={{ marginBottom: 16 }} />
          <h3 style={{ fontSize: 16, fontWeight: 500, color: '#171717', marginBottom: 8 }}>No clusters yet</h3>
          <p style={{ fontSize: 14, color: '#6B6B6B' }}>Clusters will appear here once pain points are grouped by theme.</p>
        </div>
      )}
    </div>
  );
}

function ClusterCard({ cluster, clusterPPs, uniqueCustomers, totalArr, severityCounts, total, editingId, editName, setEditName, startEdit, saveEdit, mergeMode, mergeSelection, toggleMergeSelect, role, onSplitCluster, onGenerateBrief }) {
  const [hover, setHover] = useState(false);
  const isSelected = mergeSelection.includes(cluster.id);

  return (
    <div
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onClick={() => mergeMode && toggleMergeSelect(cluster.id)}
      style={{
        ...styles.card,
        ...(hover ? styles.cardHover : {}),
        ...(isSelected ? { boxShadow: '0 0 0 2px #171717', transform: 'translateY(-1px)' } : {}),
        cursor: mergeMode ? 'pointer' : 'default',
      }}
    >
      {editingId === cluster.id ? (
        <input value={editName} onChange={e => setEditName(e.target.value)}
          onBlur={saveEdit} onKeyDown={e => e.key === 'Enter' && saveEdit()}
          autoFocus style={{ ...styles.input, fontSize: 16, fontWeight: 500, padding: '4px 8px', marginBottom: 12 }} />
      ) : (
        <h3 onClick={() => startEdit(cluster)} style={{
          fontSize: 16, fontWeight: 500, color: '#0A0A0A', letterSpacing: '-0.025em',
          marginBottom: 4, cursor: role === 'PM' ? 'text' : 'default',
        }}>{cluster.name}</h3>
      )}
      <p style={{ fontSize: 12, color: '#6B6B6B', marginBottom: 16 }}>{cluster.description}</p>

      <div style={{ display: 'flex', gap: 24, marginBottom: 16 }}>
        <div>
          <div style={{ fontSize: 11, color: '#A3A3A3', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Pain Points</div>
          <div style={{ fontSize: 20, fontWeight: 500, color: '#0A0A0A', fontFamily: "'Geist Mono', 'SF Mono', monospace" }}><AnimatedNumber value={clusterPPs.length} /></div>
        </div>
        <div>
          <div style={{ fontSize: 11, color: '#A3A3A3', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Frequency</div>
          <div style={{ fontSize: 20, fontWeight: 500, color: '#0A0A0A', fontFamily: "'Geist Mono', 'SF Mono', monospace" }}><AnimatedNumber value={uniqueCustomers.length} /></div>
        </div>
        <div>
          <div style={{ fontSize: 11, color: '#A3A3A3', textTransform: 'uppercase', letterSpacing: '0.05em' }}>ARR Impact</div>
          <div style={{ fontSize: 20, fontWeight: 500, color: '#0A0A0A', fontFamily: "'Geist Mono', 'SF Mono', monospace" }}><AnimatedNumber value={totalArr} prefix="$" suffix="k" /></div>
        </div>
      </div>

      {/* Customer initials */}
      <div style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
        {uniqueCustomers.slice(0, 3).map((name, i) => (
          <div key={i} style={{
            width: 28, height: 28, borderRadius: '50%', background: 'rgba(0,0,0,0.05)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 10, fontWeight: 600, color: '#6B6B6B',
          }}>
            {name.split(' ').map(w => w[0]).join('').slice(0, 2)}
          </div>
        ))}
      </div>

      {/* Severity bar */}
      <div style={{ height: 4, borderRadius: 2, display: 'flex', overflow: 'hidden', background: '#F0F0F0' }}>
        {severityCounts.high > 0 && <div style={{ width: `${(severityCounts.high / total) * 100}%`, background: SEVERITY_COLORS.high }} />}
        {severityCounts.medium > 0 && <div style={{ width: `${(severityCounts.medium / total) * 100}%`, background: SEVERITY_COLORS.medium }} />}
        {severityCounts.low > 0 && <div style={{ width: `${(severityCounts.low / total) * 100}%`, background: SEVERITY_COLORS.low }} />}
      </div>

      {role === 'PM' && !mergeMode && (
        <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
          <button onClick={(e) => { e.stopPropagation(); onGenerateBrief(cluster.id); }}
            style={styles.btnPrimary}>
            <FileText size={13} /> Generate Brief
          </button>
          {clusterPPs.length >= 2 && (
            <button onClick={(e) => { e.stopPropagation(); onSplitCluster(cluster.id); }}
              style={styles.btnSecondary}>
              Split
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Animated Number ───
function AnimatedNumber({ value, prefix = '', suffix = '' }) {
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(value);

  useEffect(() => {
    const from = prevRef.current;
    const to = value;
    if (from === to) return;
    const duration = 300;
    const start = performance.now();
    const animate = (now) => {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(from + (to - from) * eased));
      if (progress < 1) requestAnimationFrame(animate);
    };
    requestAnimationFrame(animate);
    prevRef.current = to;
  }, [value]);

  return <>{prefix}{display}{suffix}</>;
}

// ─── Prioritisation Matrix ───
function PrioritisationMatrix({ clusters, painPoints, onSelectCluster }) {
  const data = useMemo(() => {
    return clusters.map(cluster => {
      const clusterPPs = painPoints.filter(p => cluster.painPointIds.includes(p.id));
      const uniqueCustomers = [...new Set(clusterPPs.map(p => p.customerName))];
      const totalArr = clusterPPs.reduce((sum, p) => sum + (p.arr || 0), 0);
      return {
        id: cluster.id,
        name: cluster.name,
        x: uniqueCustomers.length,
        y: totalArr,
        z: clusterPPs.length,
        customers: uniqueCustomers.length,
        ppCount: clusterPPs.length,
      };
    }).filter(d => d.ppCount > 0);
  }, [clusters, painPoints]);

  if (data.length === 0) {
    return (
      <div style={{ textAlign: 'center', paddingTop: 80 }}>
        <ScatterChartIcon size={48} color="#D4D4D4" />
        <h3 style={{ fontSize: 16, fontWeight: 500, color: '#171717', marginTop: 16, marginBottom: 8 }}>No data for matrix</h3>
        <p style={{ fontSize: 14, color: '#6B6B6B' }}>Clusters with pain points will appear as bubbles on this chart.</p>
      </div>
    );
  }

  const maxZ = Math.max(...data.map(d => d.z), 1);

  const CustomTooltipContent = ({ active, payload }) => {
    if (!active || !payload || !payload.length) return null;
    const d = payload[0].payload;
    return (
      <div style={{
        background: '#171717', color: '#fff', padding: '10px 14px', borderRadius: 6,
        fontSize: 12, lineHeight: 1.5, boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
      }}>
        <div style={{ fontWeight: 500, marginBottom: 4 }}>{d.name}</div>
        <div style={{ color: '#A3A3A3' }}>{d.ppCount} pain points · {d.customers} customers</div>
        <div style={{ color: '#A3A3A3', fontFamily: "'Geist Mono', monospace" }}>${d.y}k ARR</div>
      </div>
    );
  };

  const CustomDot = (props) => {
    const { cx, cy, payload } = props;
    const size = Math.max(20, (payload.z / maxZ) * 60);
    return (
      <g onClick={() => onSelectCluster(payload.id)} style={{ cursor: 'pointer' }}>
        <circle cx={cx} cy={cy} r={size / 2} fill="rgba(23,23,23,0.3)" stroke="#171717" strokeWidth={1.5}
          style={{ transition: 'all 200ms ease' }}
          onMouseEnter={(e) => { e.target.setAttribute('r', size / 2 * 1.1); e.target.style.filter = 'drop-shadow(0 0 8px rgba(0,0,0,0.12))'; }}
          onMouseLeave={(e) => { e.target.setAttribute('r', size / 2); e.target.style.filter = 'none'; }}
        />
        {size > 30 && (
          <text x={cx} y={cy + size / 2 + 14} textAnchor="middle" fill="#6B6B6B" fontSize={11} fontWeight={400}>
            {payload.name.length > 20 ? payload.name.slice(0, 18) + '...' : payload.name}
          </text>
        )}
      </g>
    );
  };

  return (
    <div>
      <h2 style={{ fontSize: 18, fontWeight: 500, color: '#0A0A0A', letterSpacing: '-0.025em', marginBottom: 32 }}>Prioritisation Matrix</h2>
      <div style={{ width: '100%', height: 480 }}>
        <ResponsiveContainer>
          <ScatterChart margin={{ top: 20, right: 40, bottom: 40, left: 20 }}>
            <XAxis
              dataKey="x" type="number" name="Frequency"
              tick={{ fill: '#737373', fontSize: 12 }}
              axisLine={{ stroke: 'rgba(0,0,0,0.06)' }}
              tickLine={false}
              label={{ value: 'Frequency (unique customers)', position: 'bottom', offset: 16, fill: '#737373', fontSize: 12 }}
            />
            <YAxis
              dataKey="y" type="number" name="ARR Impact"
              tick={{ fill: '#737373', fontSize: 12 }}
              axisLine={{ stroke: 'rgba(0,0,0,0.06)' }}
              tickLine={false}
              tickFormatter={(v) => `$${v}k`}
              label={{ value: 'Revenue Impact (ARR)', angle: -90, position: 'insideLeft', offset: 0, fill: '#737373', fontSize: 12 }}
            />
            <RechartsTooltip content={<CustomTooltipContent />} cursor={false} />
            <Scatter data={data} shape={<CustomDot />} />
          </ScatterChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

// ─── Command Palette ───
function CommandPalette({ onClose, onAction }) {
  const [query, setQuery] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const actions = [
    { id: 'new', label: 'New Submission', description: 'Submit a new customer call', icon: Plus },
    { id: 'clusters', label: 'View Clusters', description: 'Open cluster dashboard', icon: LayoutGrid },
    { id: 'briefs', label: 'View Briefs', description: 'See generated briefs', icon: FileText },
    { id: 'matrix', label: 'View Matrix', description: 'Open prioritisation matrix', icon: ScatterChartIcon },
    { id: 'kanban', label: 'View Kanban', description: 'Open kanban board', icon: MessageSquare },
  ];

  const filtered = actions.filter(a =>
    a.label.toLowerCase().includes(query.toLowerCase()) ||
    a.description.toLowerCase().includes(query.toLowerCase())
  );

  const [selected, setSelected] = useState(0);

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setSelected(s => Math.min(s + 1, filtered.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setSelected(s => Math.max(s - 1, 0)); }
    else if (e.key === 'Enter' && filtered[selected]) { onAction(filtered[selected].id); onClose(); }
    else if (e.key === 'Escape') { onClose(); }
  };

  return (
    <>
      <div onClick={onClose} style={{
        position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.3)', backdropFilter: 'blur(4px)', zIndex: 5000,
      }} />
      <div style={{
        position: 'fixed', top: '20%', left: '50%', transform: 'translateX(-50%)',
        width: 520, background: '#fff', borderRadius: 12,
        boxShadow: '0 24px 48px rgba(0,0,0,0.15), 0 0 0 1px rgba(0,0,0,0.05)',
        zIndex: 5001, overflow: 'hidden',
        animation: 'cmdPaletteIn 150ms cubic-bezier(0.16,1,0.3,1)',
      }}>
        <style>{`@keyframes cmdPaletteIn { from { opacity: 0; transform: translateX(-50%) scale(0.98); } to { opacity: 1; transform: translateX(-50%) scale(1); } }`}</style>
        <div style={{ padding: '12px 16px', borderBottom: '1px solid rgba(0,0,0,0.06)', display: 'flex', alignItems: 'center', gap: 10 }}>
          <Search size={16} color="#A3A3A3" />
          <input
            ref={inputRef}
            value={query}
            onChange={e => { setQuery(e.target.value); setSelected(0); }}
            onKeyDown={handleKeyDown}
            placeholder="Type a command..."
            style={{
              flex: 1, border: 'none', outline: 'none', fontSize: 14, fontFamily: 'inherit',
              background: 'transparent', color: '#171717',
            }}
          />
          <kbd style={{
            fontSize: 11, color: '#A3A3A3', background: 'rgba(0,0,0,0.04)', padding: '2px 6px',
            borderRadius: 4, fontFamily: "'Geist Mono', monospace",
          }}>ESC</kbd>
        </div>
        <div style={{ maxHeight: 320, overflowY: 'auto', padding: 4 }}>
          {filtered.map((action, i) => {
            const Icon = action.icon;
            return (
              <div
                key={action.id}
                onClick={() => { onAction(action.id); onClose(); }}
                onMouseEnter={() => setSelected(i)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px',
                  borderRadius: 8, cursor: 'pointer',
                  background: i === selected ? 'rgba(0,0,0,0.04)' : 'transparent',
                  transition: 'background 80ms ease',
                }}
              >
                <Icon size={16} color={i === selected ? '#171717' : '#A3A3A3'} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 14, color: '#171717', fontWeight: 400 }}>{action.label}</div>
                  <div style={{ fontSize: 12, color: '#A3A3A3' }}>{action.description}</div>
                </div>
              </div>
            );
          })}
          {filtered.length === 0 && (
            <div style={{ padding: 20, textAlign: 'center', color: '#A3A3A3', fontSize: 13 }}>No results</div>
          )}
        </div>
      </div>
    </>
  );
}

// ─── Skeleton Loading ───
function SkeletonLoader() {
  return (
    <div style={{ display: 'flex', height: '100vh' }}>
      <style>{`
        @keyframes shimmerSweep {
          0% { background-position: -200% 0; }
          100% { background-position: 200% 0; }
        }
        .sk { background: linear-gradient(90deg, #F0F0F0 25%, #E8E8E8 50%, #F0F0F0 75%); background-size: 200% 100%; animation: shimmerSweep 1.5s ease infinite; border-radius: 6px; }
      `}</style>
      <div style={{ width: 52, background: '#fff', borderRight: '1px solid rgba(0,0,0,0.06)', padding: '16px 8px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
        <div className="sk" style={{ width: 36, height: 36, borderRadius: '50%' }} />
      </div>
      <div style={{ flex: 1 }}>
        <div style={{ height: 56, background: '#fff', borderBottom: '1px solid rgba(0,0,0,0.06)', display: 'flex', alignItems: 'center', padding: '0 24px', justifyContent: 'space-between' }}>
          <div className="sk" style={{ width: 100, height: 16 }} />
          <div style={{ display: 'flex', gap: 12 }}>
            <div className="sk" style={{ width: 120, height: 32 }} />
            <div className="sk" style={{ width: 64, height: 32 }} />
          </div>
        </div>
        <div style={{ height: 44, background: '#fff', borderBottom: '1px solid rgba(0,0,0,0.06)', display: 'flex', alignItems: 'center', padding: '0 32px', gap: 16 }}>
          <div className="sk" style={{ width: 80, height: 14 }} />
          <div className="sk" style={{ width: 80, height: 14 }} />
          <div className="sk" style={{ width: 60, height: 14 }} />
        </div>
        <div style={{ display: 'flex', padding: 16, gap: 0 }}>
          {[1, 2, 3, 4, 5].map(i => (
            <div key={i} style={{ flex: 1, padding: '16px 12px', borderRight: i < 5 ? '1px solid rgba(0,0,0,0.06)' : 'none' }}>
              <div className="sk" style={{ width: 60, height: 10, marginBottom: 16 }} />
              {[1, 2].map(j => (
                <div key={j} className="sk" style={{ height: 80, marginBottom: 8 }} />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Main App ───
export default function App() {
  const [role, setRole] = useState('PM');
  const [activeTab, setActiveTab] = useState('kanban');
  const [painPoints, setPainPoints] = useState([]);
  const [clusters, setClusters] = useState([]);
  const [briefs, setBriefs] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [showSubmission, setShowSubmission] = useState(false);
  const [selectedPainPoint, setSelectedPainPoint] = useState(null);
  const [toast, setToast] = useState(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [roleDropdownOpen, setRoleDropdownOpen] = useState(false);
  const [showCommandPalette, setShowCommandPalette] = useState(false);

  const showToast = useCallback((msg) => setToast(msg), []);

  // ⌘K keyboard shortcut
  useEffect(() => {
    const handler = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setShowCommandPalette(prev => !prev);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const handleCommandAction = useCallback((actionId) => {
    switch (actionId) {
      case 'new': setShowSubmission(true); break;
      case 'clusters': setActiveTab('clusters'); break;
      case 'briefs': setRole('Engineer'); break;
      case 'matrix': setActiveTab('matrix'); break;
      case 'kanban': setActiveTab('kanban'); break;
      default: break;
    }
  }, []);

  // Load data
  useEffect(() => {
    (async () => {
      const data = await storage.load();
      if (data && data.painPoints && data.painPoints.length > 0) {
        setPainPoints(data.painPoints);
        setClusters(data.clusters || []);
        setBriefs(data.briefs || []);
      } else {
        const sample = createSampleData();
        setPainPoints(sample.painPoints);
        setClusters(sample.clusters);
        setBriefs(sample.briefs);
      }
      setLoaded(true);
    })();
  }, []);

  // Save data on changes
  useEffect(() => {
    if (loaded) {
      storage.save({ painPoints, clusters, briefs });
    }
  }, [painPoints, clusters, briefs, loaded]);

  const handleSubmitPainPoints = (newPoints) => {
    const created = newPoints.map(p => ({
      id: uuid(), ...p, status: 'new', clusterId: null, createdAt: p.date ? new Date(p.date).toISOString() : new Date().toISOString(),
    }));
    setPainPoints(prev => [...created, ...prev]);
    showToast(`${created.length} pain point${created.length > 1 ? 's' : ''} added`);
  };

  const handleUpdatePainPoint = (updated) => {
    setPainPoints(prev => {
      const next = prev.map(p => p.id === updated.id ? updated : p);
      // Update cluster painPointIds
      if (updated.clusterId) {
        setClusters(cls => cls.map(c => {
          if (c.id === updated.clusterId && !c.painPointIds.includes(updated.id)) {
            return { ...c, painPointIds: [...c.painPointIds, updated.id] };
          }
          if (c.id !== updated.clusterId && c.painPointIds.includes(updated.id)) {
            return { ...c, painPointIds: c.painPointIds.filter(id => id !== updated.id) };
          }
          return c;
        }));
      }
      return next;
    });
    setSelectedPainPoint(updated);
  };

  const handleUpdateCluster = (id, updates) => {
    setClusters(prev => prev.map(c => c.id === id ? { ...c, ...updates } : c));
  };

  const handleMergeClusters = (id1, id2) => {
    setClusters(prev => {
      const c1 = prev.find(c => c.id === id1);
      const c2 = prev.find(c => c.id === id2);
      if (!c1 || !c2) return prev;
      const merged = {
        ...c1,
        painPointIds: [...new Set([...c1.painPointIds, ...c2.painPointIds])],
        description: `${c1.description}. ${c2.description}`,
      };
      // Update pain points that were in c2 to now reference c1
      setPainPoints(pps => pps.map(p => p.clusterId === id2 ? { ...p, clusterId: id1 } : p));
      return prev.map(c => c.id === id1 ? merged : c).filter(c => c.id !== id2);
    });
  };

  const handleSplitCluster = (clusterId) => {
    setClusters(prev => {
      const cluster = prev.find(c => c.id === clusterId);
      if (!cluster || cluster.painPointIds.length < 2) return prev;
      const half = Math.ceil(cluster.painPointIds.length / 2);
      const ids1 = cluster.painPointIds.slice(0, half);
      const ids2 = cluster.painPointIds.slice(half);
      const newId = uuid();
      const updated = { ...cluster, painPointIds: ids1 };
      const newCluster = { id: newId, name: `${cluster.name} (split)`, description: cluster.description, painPointIds: ids2, createdAt: new Date().toISOString() };
      setPainPoints(pps => pps.map(p => ids2.includes(p.id) ? { ...p, clusterId: newId } : p));
      return prev.map(c => c.id === clusterId ? updated : c).concat(newCluster);
    });
    showToast('Cluster split');
  };

  const handleGenerateBrief = (clusterId) => {
    const cluster = clusters.find(c => c.id === clusterId);
    if (!cluster) return;
    const clusterPPs = painPoints.filter(p => cluster.painPointIds.includes(p.id));
    const uniqueCustomers = [...new Set(clusterPPs.map(p => p.customerName))];

    const segmentMap = {};
    clusterPPs.forEach(p => {
      if (!segmentMap[p.customerSegment]) segmentMap[p.customerSegment] = { segment: p.customerSegment, customers: new Set(), totalArr: 0 };
      segmentMap[p.customerSegment].customers.add(p.customerName);
      segmentMap[p.customerSegment].totalArr += (p.arr || 0);
    });
    const affectedSegments = Object.values(segmentMap).map(s => ({ segment: s.segment, customerCount: s.customers.size, totalArr: s.totalArr }));

    const brief = {
      id: uuid(),
      clusterId: cluster.id,
      clusterName: cluster.name,
      summary: `Multiple customers have reported issues related to ${cluster.name.toLowerCase()}. ${cluster.description}. This affects ${uniqueCustomers.length} customer${uniqueCustomers.length > 1 ? 's' : ''} with a combined ARR impact, making it a priority area for product investment.`,
      customerQuotes: clusterPPs.slice(0, 4).map(p => p.text),
      userStories: [
        { story: `As a fund operations manager, I want streamlined ${cluster.name.toLowerCase()} workflows, so that I can reduce manual effort and improve accuracy`, acceptance: ['Automated workflow reduces manual steps by 50%', 'Real-time status tracking available', 'Audit trail for all actions'] },
        { story: `As an investor relations manager, I want a centralised view of all ${cluster.name.toLowerCase()} activities, so that I can respond to LP queries faster`, acceptance: ['Single dashboard view of all relevant data', 'Search and filter capabilities', 'Export functionality for reporting'] },
      ],
      affectedSegments,
      sources: clusterPPs.map(p => ({ customerName: p.customerName, date: p.createdAt, submitter: p.submitterName, text: p.text })),
      createdAt: new Date().toISOString(),
    };

    setBriefs(prev => [brief, ...prev]);
    // Update pain point statuses to 'briefed'
    setPainPoints(pps => pps.map(p => cluster.painPointIds.includes(p.id) ? { ...p, status: 'briefed' } : p));
    showToast('Brief generated');
  };

  const handleReset = async () => {
    await storage.clear();
    const sample = createSampleData();
    setPainPoints(sample.painPoints);
    setClusters(sample.clusters);
    setBriefs(sample.briefs);
    setShowResetConfirm(false);
    showToast('Data reset to sample data');
  };

  // Counts for tabs
  const kanbanCount = painPoints.length;
  const clusterCount = clusters.length;

  if (!loaded) return <SkeletonLoader />;

  return (
    <div style={{ display: 'flex', height: '100vh' }}>
      {/* Sidebar */}
      <div style={styles.sidebar}>
        <div style={styles.sidebarIcon(true)} title="Pain Points"><MessageSquare size={18} /></div>
        <div style={{ flex: 1 }} />
        <div onClick={() => setShowResetConfirm(true)} style={{ ...styles.sidebarIcon(false), marginBottom: 16, cursor: 'pointer' }} title="Settings">
          <Settings size={18} />
        </div>
      </div>

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        {/* Top Bar */}
        <div style={styles.topBar}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <span style={styles.appName}>PainPoint</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {/* ⌘K hint */}
            <button onClick={() => setShowCommandPalette(true)} style={{
              ...styles.btnGhost, display: 'flex', alignItems: 'center', gap: 6, padding: '6px 10px',
              border: '1px solid rgba(0,0,0,0.06)', borderRadius: 6,
            }}>
              <Search size={13} color="#A3A3A3" />
              <kbd style={{ fontSize: 11, color: '#A3A3A3', fontFamily: "'Geist Mono', monospace" }}>
                {navigator.platform?.includes('Mac') ? '⌘' : 'Ctrl+'}K
              </kbd>
            </button>
            {/* Role Switcher */}
            <div style={{ position: 'relative' }}>
              <button onClick={() => setRoleDropdownOpen(!roleDropdownOpen)}
                style={{ ...styles.btnGhost, display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
                {role === 'PM' ? 'Product Manager' : role === 'CS' ? 'Customer Success' : 'Engineer'}
                <ChevronDown size={14} />
              </button>
              {roleDropdownOpen && (
                <>
                  <div onClick={() => setRoleDropdownOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 99 }} />
                  <div style={{
                    position: 'absolute', top: '100%', right: 0, background: '#fff', borderRadius: 8,
                    boxShadow: '0 4px 12px rgba(0,0,0,0.1), 0 0 0 1px rgba(0,0,0,0.05)',
                    padding: 4, zIndex: 100, minWidth: 160,
                  }}>
                    {[['PM', 'Product Manager'], ['CS', 'Customer Success'], ['Engineer', 'Engineer']].map(([r, label]) => (
                      <button key={r} onClick={() => { setRole(r); setRoleDropdownOpen(false); if (r === 'Engineer') setActiveTab('kanban'); }}
                        style={{
                          ...styles.btnGhost, width: '100%', textAlign: 'left', padding: '8px 12px',
                          color: role === r ? '#0A0A0A' : '#6B6B6B', fontWeight: role === r ? 500 : 400,
                          background: role === r ? 'rgba(0,0,0,0.03)' : 'transparent', borderRadius: 6,
                        }}>{label}</button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {(role === 'PM' || role === 'CS') && (
              <button onClick={() => setShowSubmission(true)} style={styles.btnPrimary}>
                <Plus size={14} /> New
              </button>
            )}
          </div>
        </div>

        {/* Tab Navigation (PM/CS only) */}
        {role !== 'Engineer' && (
          <div style={{
            display: 'flex', gap: 0, padding: '0 32px',
            borderBottom: '1px solid rgba(0,0,0,0.06)', background: '#fff',
          }}>
            {[
              ['kanban', 'Kanban', kanbanCount],
              ['clusters', 'Clusters', clusterCount],
              ['matrix', 'Matrix', null],
            ].map(([tab, label, count]) => (
              <button key={tab} onClick={() => setActiveTab(tab)} style={{
                ...styles.btnGhost, borderRadius: 0, padding: '12px 16px', fontSize: 13,
                color: activeTab === tab ? '#0A0A0A' : '#6B6B6B',
                borderBottom: activeTab === tab ? '2px solid #0A0A0A' : '2px solid transparent',
                fontWeight: activeTab === tab ? 500 : 400,
              }}>
                {label} {count !== null && <span style={{ color: '#A3A3A3', fontSize: 12, marginLeft: 4 }}>({count})</span>}
              </button>
            ))}
          </div>
        )}

        {/* Main Content */}
        <div style={{ flex: 1, overflow: 'auto', padding: role === 'Engineer' ? 32 : 0 }}>
          <div style={{ maxWidth: role === 'Engineer' ? 1200 : 'none', margin: role === 'Engineer' ? '0 auto' : 0, height: '100%' }}>
            {role === 'Engineer' ? (
              <EngineerBriefList briefs={briefs} />
            ) : (
              <>
                {activeTab === 'kanban' && (
                  <KanbanBoard painPoints={painPoints} clusters={clusters}
                    onSelectPainPoint={setSelectedPainPoint}
                    onUpdatePainPoint={handleUpdatePainPoint}
                    role={role} />
                )}
                {activeTab === 'clusters' && (
                  <div style={{ padding: 32, maxWidth: 1200, margin: '0 auto' }}>
                    <ClusterDashboard clusters={clusters} painPoints={painPoints}
                      onUpdateCluster={handleUpdateCluster}
                      onMergeClusters={handleMergeClusters}
                      onSplitCluster={handleSplitCluster}
                      onGenerateBrief={handleGenerateBrief}
                      role={role} showToast={showToast} />
                  </div>
                )}
                {activeTab === 'matrix' && (
                  <div style={{ padding: 32, maxWidth: 1200, margin: '0 auto' }}>
                    <PrioritisationMatrix clusters={clusters} painPoints={painPoints} onSelectCluster={(clusterId) => { setActiveTab('clusters'); }} />
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Modals & Overlays */}
      {showSubmission && (
        <SubmissionModal onClose={() => setShowSubmission(false)} onSubmit={handleSubmitPainPoints} role={role} />
      )}
      {selectedPainPoint && (
        <SidePanel painPoint={selectedPainPoint} clusters={clusters}
          onClose={() => setSelectedPainPoint(null)}
          onUpdate={handleUpdatePainPoint} role={role} />
      )}
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      {showCommandPalette && (
        <CommandPalette onClose={() => setShowCommandPalette(false)} onAction={handleCommandAction} />
      )}
      {showResetConfirm && (
        <>
          <div onClick={() => setShowResetConfirm(false)} style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.2)', backdropFilter: 'blur(2px)', zIndex: 3000,
          }} />
          <div style={{
            position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
            background: '#fff', borderRadius: 12, padding: 32, zIndex: 3001, width: 400,
            boxShadow: '0 24px 48px rgba(0,0,0,0.12)',
          }}>
            <h3 style={{ fontSize: 16, fontWeight: 500, color: '#0A0A0A', marginBottom: 12 }}>Reset All Data?</h3>
            <p style={{ fontSize: 14, color: '#6B6B6B', marginBottom: 24 }}>This will clear all data and reload with sample data. This action cannot be undone.</p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
              <button onClick={() => setShowResetConfirm(false)} style={styles.btnSecondary}>Cancel</button>
              <button onClick={handleReset} style={{ ...styles.btnPrimary, background: '#E5484D' }}>Reset Data</button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// ─── Engineer Brief List ───
function EngineerBriefList({ briefs }) {
  const [selectedBrief, setSelectedBrief] = useState(null);

  if (selectedBrief) {
    return <BriefDetail brief={selectedBrief} onBack={() => setSelectedBrief(null)} />;
  }

  if (briefs.length === 0) {
    return (
      <div style={{ textAlign: 'center', paddingTop: 80 }}>
        <FileText size={48} color="#D4D4D4" />
        <h3 style={{ fontSize: 16, fontWeight: 500, color: '#171717', marginTop: 16, marginBottom: 8 }}>No briefs yet</h3>
        <p style={{ fontSize: 14, color: '#6B6B6B' }}>Engineer briefs will appear here once a PM generates them from clustered pain points.</p>
      </div>
    );
  }

  return (
    <div>
      <h2 style={{ fontSize: 18, fontWeight: 500, color: '#0A0A0A', letterSpacing: '-0.025em', marginBottom: 24 }}>Engineer Briefs</h2>
      <div style={{ display: 'grid', gap: 16 }}>
        {briefs.map(b => (
          <BriefCard key={b.id} brief={b} onClick={() => setSelectedBrief(b)} />
        ))}
      </div>
    </div>
  );
}

function BriefCard({ brief, onClick }) {
  const [hover, setHover] = useState(false);
  const totalArr = brief.affectedSegments.reduce((sum, s) => sum + s.totalArr, 0);
  return (
    <div onClick={onClick} onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
      style={{ ...styles.card, ...(hover ? styles.cardHover : {}) }}>
      <h3 style={{ fontSize: 15, fontWeight: 500, color: '#0A0A0A', letterSpacing: '-0.025em', marginBottom: 8 }}>{brief.clusterName}</h3>
      <div style={{ display: 'flex', gap: 20, fontSize: 12, color: '#6B6B6B' }}>
        <span>{new Date(brief.createdAt).toLocaleDateString()}</span>
        <span>{brief.sources.length} pain points</span>
        <span style={{ fontFamily: "'Geist Mono', monospace" }}>${totalArr}k ARR</span>
      </div>
    </div>
  );
}

function BriefDetail({ brief, onBack }) {
  const [copied, setCopied] = useState(false);
  const totalArr = brief.affectedSegments.reduce((sum, s) => sum + s.totalArr, 0);

  const handleCopy = () => {
    const md = `# ${brief.clusterName}\n\n## Summary\n${brief.summary}\n\n## Customer Quotes\n${brief.customerQuotes.map(q => `> ${q}`).join('\n\n')}\n\n## User Stories\n${brief.userStories.map(s => `### ${s.story}\n${s.acceptance.map(a => `- [ ] ${a}`).join('\n')}`).join('\n\n')}\n\n## Affected Segments\n| Segment | Customers | ARR |\n|---------|-----------|-----|\n${brief.affectedSegments.map(s => `| ${s.segment} | ${s.customerCount} | $${s.totalArr}k |`).join('\n')}\n\n**Total ARR at stake: $${totalArr}k**`;
    navigator.clipboard.writeText(md);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div style={{ maxWidth: 720, margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32 }}>
        <button onClick={onBack} style={styles.btnGhost}>← Back</button>
        <button onClick={handleCopy} style={styles.btnSecondary}>
          {copied ? <><Check size={14} /> Copied</> : <><Copy size={14} /> Copy as Markdown</>}
        </button>
      </div>

      <h1 style={{ fontSize: 28, fontWeight: 500, color: '#0A0A0A', letterSpacing: '-0.025em', marginBottom: 32 }}>{brief.clusterName}</h1>

      <section style={{ marginBottom: 40 }}>
        <h2 style={{ fontSize: 13, fontWeight: 500, color: '#737373', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 12 }}>Summary</h2>
        <p style={{ fontSize: 15, lineHeight: 1.7, color: '#171717' }}>{brief.summary}</p>
      </section>

      <section style={{ marginBottom: 40 }}>
        <h2 style={{ fontSize: 13, fontWeight: 500, color: '#737373', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 12 }}>Customer Quotes</h2>
        {brief.customerQuotes.map((q, i) => (
          <blockquote key={i} style={{
            borderLeft: '3px solid #171717', paddingLeft: 16, margin: '0 0 16px 0',
            fontSize: 14, color: '#6B6B6B', lineHeight: 1.6, fontStyle: 'italic',
          }}>"{q}"</blockquote>
        ))}
      </section>

      <section style={{ marginBottom: 40 }}>
        <h2 style={{ fontSize: 13, fontWeight: 500, color: '#737373', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 12 }}>User Stories</h2>
        {brief.userStories.map((s, i) => (
          <div key={i} style={{ ...styles.card, marginBottom: 12 }}>
            <p style={{ fontSize: 14, fontWeight: 500, color: '#0A0A0A', lineHeight: 1.5, marginBottom: 12 }}>{s.story}</p>
            <div style={{ fontSize: 13, color: '#6B6B6B' }}>
              {s.acceptance.map((a, j) => (
                <div key={j} style={{ display: 'flex', gap: 8, marginBottom: 4 }}>
                  <span style={{ color: '#A3A3A3' }}>•</span> {a}
                </div>
              ))}
            </div>
          </div>
        ))}
      </section>

      <section style={{ marginBottom: 40 }}>
        <h2 style={{ fontSize: 13, fontWeight: 500, color: '#737373', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 12 }}>Affected Segments</h2>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
          <thead>
            <tr style={{ borderBottom: '1px solid rgba(0,0,0,0.06)' }}>
              <th style={{ textAlign: 'left', padding: '8px 0', color: '#737373', fontWeight: 500, fontSize: 12 }}>Segment</th>
              <th style={{ textAlign: 'right', padding: '8px 0', color: '#737373', fontWeight: 500, fontSize: 12 }}>Customers</th>
              <th style={{ textAlign: 'right', padding: '8px 0', color: '#737373', fontWeight: 500, fontSize: 12 }}>ARR</th>
            </tr>
          </thead>
          <tbody>
            {brief.affectedSegments.map((s, i) => (
              <tr key={i} style={{ borderBottom: '1px solid rgba(0,0,0,0.06)' }}>
                <td style={{ padding: '10px 0' }}>{s.segment}</td>
                <td style={{ textAlign: 'right', padding: '10px 0', fontFamily: "'Geist Mono', monospace", fontSize: 13 }}>{s.customerCount}</td>
                <td style={{ textAlign: 'right', padding: '10px 0', fontFamily: "'Geist Mono', monospace", fontSize: 13 }}>${s.totalArr}k</td>
              </tr>
            ))}
            <tr>
              <td style={{ padding: '10px 0', fontWeight: 500 }}>Total</td>
              <td style={{ textAlign: 'right', padding: '10px 0' }}></td>
              <td style={{ textAlign: 'right', padding: '10px 0', fontWeight: 500, fontFamily: "'Geist Mono', monospace", fontSize: 13 }}>${totalArr}k</td>
            </tr>
          </tbody>
        </table>
      </section>

      <section>
        <h2 style={{ fontSize: 13, fontWeight: 500, color: '#737373', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 12 }}>Sources</h2>
        {brief.sources.map((s, i) => (
          <div key={i} style={{ ...styles.card, marginBottom: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 12, color: '#6B6B6B' }}>
              <span>{s.customerName}</span>
              <span>{new Date(s.date).toLocaleDateString()} · {s.submitter}</span>
            </div>
            <p style={{ fontSize: 13, color: '#171717', lineHeight: 1.5 }}>{s.text}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
