import { useState } from 'react';
import { api } from './api';
import { taka } from './format';
import { Notice, useGuard, useLoad } from './ui.jsx';

export default function Setup({ branches, reloadBranches }) {
  const programs = useLoad(() => api('/programs'), []);
  return (
    <>
      <BranchForm branches={branches} reload={reloadBranches} />
      <ProgramForm reload={programs.reload} />
      <section className="card">
        <h2>Program and Course Fees</h2>
        <Notice n={programs.error && { type: 'error', text: programs.error }} />
        {programs.loading && !programs.data && <p>Loading…</p>}
        {programs.data?.length === 0 && <p>No programs added yet.</p>}
        {programs.data?.map((p) => (
          <div key={p.id} className="program">
            <h3>{p.name}</h3>
            <table><thead><tr><th>Course</th><th>Fee</th><th /></tr></thead>
              <tbody>{p.courses.map((c) => <FeeRow key={c.id} c={c} reload={programs.reload} />)}</tbody></table>
          </div>
        ))}
      </section>
    </>
  );
}

function autoCode(name) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return '';
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  return words[0].slice(0, 2).toUpperCase();
}

function BranchForm({ branches, reload }) {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [manualCode, setManualCode] = useState(false);
  const [msg, setMsg] = useState(null);
  const [run, loading] = useGuard();

  const onNameChange = (val) => {
    setName(val);
    if (!manualCode) setCode(autoCode(val));
  };

  const onCodeChange = (val) => {
    const clean = val.toUpperCase();
    setCode(clean);
    setManualCode(clean.length > 0);
  };

  const submit = (e) => {
    e.preventDefault();
    run(async () => {
      try {
        await api('/branches', { method: 'POST', body: { name, code: code.trim() || null } });
        setName('');
        setCode('');
        setManualCode(false);
        setMsg({ type: 'success', text: 'Branch created.' });
        reload();
      } catch (err) { setMsg({ type: 'error', text: err.message }); }
    });
  };

  return (
    <section className="card">
      <h2>Create Branch</h2>
      <form onSubmit={submit} className="row">
        <input value={name} onChange={(e) => onNameChange(e.target.value)} placeholder="Branch name..." />
        <input
          value={code}
          onChange={(e) => onCodeChange(e.target.value)}
          maxLength={2}
          style={{ width: 135 }}
          placeholder="Code (e.g. DH)"
        />
        <button disabled={loading}>{loading ? 'Saving…' : 'Create'}</button>
      </form>
      <Notice n={msg} />
      <p className="muted">
        Current branches: {branches.map((b) => `${b.name} (${b.code})`).join(', ') || 'None'}
      </p>
    </section>
  );
}

function ProgramForm({ reload }) {
  const [name, setName] = useState('');
  const [courses, setCourses] = useState([{ name: '', fee: '' }]);
  const [msg, setMsg] = useState(null);
  const [run, loading] = useGuard();
  const upd = (i, k, v) => setCourses((cs) => cs.map((c, j) => (j === i ? { ...c, [k]: v } : c)));
  const submit = (e) => {
    e.preventDefault();
    run(async () => {
      try {
        await api('/programs', { method: 'POST', body: { name, courses: courses.map((c) => ({ name: c.name, fee: c.fee === '' ? null : Number(c.fee) })) } });
        setName(''); setCourses([{ name: '', fee: '' }]); setMsg({ type: 'success', text: 'Program created.' }); reload();
      } catch (err) { setMsg({ type: 'error', text: err.message }); }
    });
  };
  return (
    <section className="card">
      <h2>Create Program (with courses)</h2>
      <form onSubmit={submit}>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Program name and Batch details..." className="wide" />
        {courses.map((c, i) => (
          <div className="row" key={i}>
            <input value={c.name} onChange={(e) => upd(i, 'name', e.target.value)} placeholder="Course name..." />
            <input type="number" min="1" step="1" value={c.fee} onChange={(e) => upd(i, 'fee', e.target.value)} placeholder="Fee (BDT)" />
            {courses.length > 1 && <button type="button" className="ghost" onClick={() => setCourses(courses.filter((_, j) => j !== i))}>Remove</button>}
          </div>
        ))}
        <div className="row">
          <button type="button" className="ghost" onClick={() => setCourses([...courses, { name: '', fee: '' }])}>+ Add Course</button>
          <button disabled={loading}>{loading ? 'Saving…' : 'Create Program'}</button>
        </div>
      </form>
      <Notice n={msg} />
    </section>
  );
}

function FeeRow({ c, reload }) {
  const [edit, setEdit] = useState(false);
  const [fee, setFee] = useState(String(c.fee));
  const [msg, setMsg] = useState(null);
  const [run, loading] = useGuard();
  const save = () => run(async () => {
    try { await api(`/courses/${c.id}`, { method: 'PATCH', body: { fee: fee === '' ? null : Number(fee) } }); setEdit(false); setMsg(null); reload(); }
    catch (err) { setMsg({ type: 'error', text: err.message }); }
  });
  return (
    <tr>
      <td>{c.name}</td>
      <td>{edit ? <input type="number" min="1" step="1" value={fee} onChange={(e) => setFee(e.target.value)} /> : taka(c.fee)}<Notice n={msg} /></td>
      <td>{edit
        ? <><button onClick={save} disabled={loading}>Save</button> <button className="ghost" onClick={() => { setEdit(false); setFee(String(c.fee)); }}>Cancel</button></>
        : <button className="ghost" onClick={() => setEdit(true)}>Change Fee</button>}</td>
    </tr>
  );
}