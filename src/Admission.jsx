import { useState } from 'react';
import { api } from './api';
import { taka } from './format';
import { Notice, useGuard, useLoad } from './ui.jsx';

export default function Admission({ branch, onOpen }) {
  const programs = useLoad(() => api('/programs'), []);
  const [f, setF] = useState({ name: '', mobile: '', programId: '', discount: '0' });
  const [picked, setPicked] = useState([]);
  const [msg, setMsg] = useState(null);
  const [result, setResult] = useState(null);
  const [run, loading] = useGuard();
  const program = programs.data?.find((p) => p.id === f.programId);

  const choose = (id) => { setF({ ...f, programId: id }); setPicked([]); };
  const toggle = (id) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  const submit = (e) => {
    e.preventDefault();
    run(async () => {
      setResult(null);
      try {
        const s = await api('/students', { method: 'POST', body: {
          name: f.name, mobile: f.mobile, programId: f.programId || null, branchId: branch.id,
          courseIds: picked, discountPercent: f.discount === '' ? 0 : Number(f.discount) } });
        setResult(s); setMsg({ type: 'success', text: 'Admission completed successfully.' });
        setF({ name: '', mobile: '', programId: '', discount: '0' }); setPicked([]);
      } catch (err) { setMsg({ type: 'error', text: err.message }); }
    });
  };

  return (
    <section className="card">
      <h2>Admission <span className="muted">({branch.name})</span></h2>
      <Notice n={programs.error && { type: 'error', text: programs.error }} />
      <form onSubmit={submit}>
        <div className="grid">
          <label>Name<input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
          <label>Mobile<input value={f.mobile} onChange={(e) => setF({ ...f, mobile: e.target.value })} placeholder="01712345678" /></label>
          <label>Program
            <select value={f.programId} onChange={(e) => choose(e.target.value)}>
              <option value="">— Select —</option>
              {programs.data?.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </label>
          <label>Discount (%)<input type="number" min="0" max="100" step="0.01" value={f.discount} onChange={(e) => setF({ ...f, discount: e.target.value })} /></label>
        </div>
        {program && (
          <fieldset><legend>Course Selection</legend>
            {program.courses.map((c) => (
              <label key={c.id} className="check">
                <input type="checkbox" checked={picked.includes(c.id)} onChange={() => toggle(c.id)} /> {c.name} — {taka(c.fee)}
              </label>
            ))}
          </fieldset>
        )}
        <button disabled={loading}>{loading ? 'Saving…' : 'Admit'}</button>
      </form>
      <Notice n={msg} />
      {result && (
        <div className="result">
          <h3>{result.name} — {result.program.name}</h3>
          <table><thead><tr><th>Course</th><th>Fee</th><th>Discount</th><th>Payable</th></tr></thead>
            <tbody>{result.courses.map((c) => <tr key={c.courseId}><td>{c.name}</td><td>{taka(c.fee)}</td><td>{taka(c.discount)}</td><td>{taka(c.payable)}</td></tr>)}</tbody>
            <tfoot><tr><th>Total ({result.discountPercent}%)</th><th>{taka(result.totalFee)}</th><th>{taka(result.totalDiscount)}</th><th>{taka(result.totalPayable)}</th></tr></tfoot></table>
          <button className="ghost" onClick={() => onOpen(result.id)}>View Student Details / Collect Payment</button>
        </div>
      )}
    </section>
  );
}
