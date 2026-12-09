import { useEffect, useRef, useState } from 'react';
import { api } from './api';
import { taka, dt, dhakaLocalToIso, newKey } from './format';
import { Notice, useGuard, useLoad } from './ui.jsx';

export function StudentList({ onOpen }) {
  const [q, setQ] = useState('');
  const [dq, setDq] = useState('');
  useEffect(() => { const t = setTimeout(() => setDq(q), 300); return () => clearTimeout(t); }, [q]);
  const { data, error, loading } = useLoad(() => api(`/students?q=${encodeURIComponent(dq)}`), [dq]);
  return (
    <section className="card">
      <h2>Student List</h2>
      <input className="wide" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name or mobile number" />
      <Notice n={error && { type: 'error', text: error }} />
      {loading && !data && <p>Loading…</p>}
      {data?.length === 0 && <p>No students found.</p>}
      {data?.length > 0 && (
        <div className="scroll"><table>
          <thead><tr><th>Name</th><th>Mobile</th><th>Program</th><th>Total Payable</th><th>Total Paid</th><th>Due</th></tr></thead>
          <tbody>{data.map((s) => (
            <tr key={s.id} className="click" onClick={() => onOpen(s.id)}>
              <td>{s.name}</td><td>{s.mobile}</td><td>{s.programName}</td>
              <td>{taka(s.totalPayable)}</td><td>{taka(s.totalPaid)}</td><td><b>{taka(s.due)}</b></td>
            </tr>))}</tbody>
        </table></div>
      )}
    </section>
  );
}

export function StudentDetail({ id, branch, onBack }) {
  const { data: s, error, loading, reload } = useLoad(() => api(`/students/${id}`), [id]);
  const [flash, setFlash] = useState(null);
  return (
    <section className="card">
      <button className="ghost" onClick={onBack}>← Back to List</button>
      <Notice n={error && { type: 'error', text: error }} />
      {loading && !s && <p>Loading…</p>}
      {s && (
        <>
          <h2>{s.name} <span className="muted">{s.mobile}</span></h2>
          <p className="muted">{s.program.name} · Admission: {s.admissionBranch.name} · Discount {s.discountPercent}%</p>
          <table><thead><tr><th>Course</th><th>Fee</th><th>Discount</th><th>Payable</th></tr></thead>
            <tbody>{s.courses.map((c) => <tr key={c.courseId}><td>{c.name}</td><td>{taka(c.fee)}</td><td>{taka(c.discount)}</td><td>{taka(c.payable)}</td></tr>)}</tbody>
            <tfoot><tr><th>Total</th><th>{taka(s.totalFee)}</th><th>{taka(s.totalDiscount)}</th><th>{taka(s.totalPayable)}</th></tr></tfoot></table>
          <div className="summary">
            <div>Total Paid<b>{taka(s.totalPaid)}</b></div>
            <div>Due<b>{taka(s.due)}</b></div>
          </div>

          <PayForm student={s} branch={branch} onDone={(m) => { setFlash(m); reload(); }} />
          <Notice n={flash} />

          <h3>Payment and Reversal</h3>
          {s.payments.length === 0 ? <p>No payments found.</p> : (
            <div className="scroll"><table>
              <thead><tr><th>Receipt</th><th>Amount</th><th>Time</th><th>Branch</th><th>Status</th><th /></tr></thead>
              <tbody>{s.payments.map((p) => <PayRow key={p.id} p={p} onDone={(m) => { setFlash(m); reload(); }} />)}</tbody>
            </table></div>
          )}
        </>
      )}
    </section>
  );
}

function PayForm({ student, branch, onDone }) {
  const [amount, setAmount] = useState('');
  const [at, setAt] = useState('');
  const [msg, setMsg] = useState(null);
  const key = useRef(newKey());
  const [run, loading] = useGuard();
  const change = (setter) => (e) => { setter(e.target.value); key.current = newKey(); };
  const submit = (e) => {
    e.preventDefault();
    run(async () => {
      try {
        const r = await api(`/students/${student.id}/payments`, { method: 'POST', headers: { 'Idempotency-Key': key.current },
          body: { branchId: branch.id, amount: amount === '' ? null : Number(amount), receivedAt: dhakaLocalToIso(at) } });
        setAmount(''); setAt(''); setMsg(null); key.current = newKey();
        onDone({ type: 'success', text: `Amount received. Receipt Number: ${r.receiptNo}` });
      } catch (err) { setMsg({ type: 'error', text: err.message }); }
    });
  };
  return (
    <form onSubmit={submit} className="payform">
      <h3>Receive Payment <span className="muted">({branch.name})</span></h3>
      <div className="row">
        <label>Amount (BDT)<input type="number" min="1" step="1" value={amount} onChange={change(setAmount)} /></label>
        <label>Time of Payment (Optional, Dhaka Time)<input type="datetime-local" value={at} onChange={change(setAt)} /></label>
        <button disabled={loading || student.due <= 0}>{loading ? 'Please wait…' : 'Receive Payment'}</button>
      </div>
      {student.due <= 0 && <p className="muted">No due amount.</p>}
      <Notice n={msg} />
    </form>
  );
}

function PayRow({ p, onDone }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [msg, setMsg] = useState(null);
  const [run, loading] = useGuard();
  const reverse = (e) => {
    e.preventDefault();
    run(async () => {
      try {
        await api(`/payments/${p.id}/reversal`, { method: 'POST', body: { reason } });
        setOpen(false); onDone({ type: 'success', text: `Receipt ${p.receiptNo} reverse done।` });
      } catch (err) { setMsg({ type: 'error', text: err.message }); }
    });
  };
  return (
    <>
      <tr className={p.reversal ? 'reversed' : ''}>
        <td>{p.receiptNo}</td><td>{taka(p.amount)}</td><td>{dt(p.receivedAt)}</td><td>{p.branchName}</td>
        <td>{p.reversal ? <>Reverse Done ({dt(p.reversal.reversedAt)})<br /><span className="muted">Reason: {p.reversal.reason}</span></> : 'Active'}</td>
        <td>{!p.reversal && <button className="danger" onClick={() => setOpen(!open)}>Reverse</button>}</td>
      </tr>
      {open && !p.reversal && (
        <tr><td colSpan="6">
          <form onSubmit={reverse} className="row">
            <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason for reversal (mandatory)" className="grow" />
            <button className="danger" disabled={loading}>{loading ? 'Please wait…' : 'Confirm Reversal'}</button>
          </form>
          <Notice n={msg} />
        </td></tr>
      )}
    </>
  );
}
