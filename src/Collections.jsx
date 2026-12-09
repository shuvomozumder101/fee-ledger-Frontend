import { useState } from 'react';
import { api } from './api';
import { taka, dt, todayDhaka } from './format';
import { Notice, useLoad } from './ui.jsx';

export default function Collections({ branch }) {
  const [date, setDate] = useState(todayDhaka());
  const { data, error, loading } = useLoad(() => api(`/branches/${branch.id}/collections?date=${date}`), [branch.id, date]);
  return (
    <section className="card">
      <h2>Daily Collection <span className="muted">({branch.name})</span></h2>
      <label>Date (Bangladesh Time)<input type="date" value={date} max={todayDhaka()} onChange={(e) => e.target.value && setDate(e.target.value)} /></label>
      <Notice n={error && { type: 'error', text: error }} />
      {loading && !data && <p>Loading…</p>}
      {data && (
        <>
          <div className="summary">
            <div>Total Collection<b>{taka(data.totalCollected)}</b></div>
            <div>Total Reversal<b>{taka(data.totalReversed)}</b></div>
            <div>Net Cash<b>{taka(data.net)}</b></div>
          </div>
          <h3>Payment ({data.payments.length})</h3>
          {data.payments.length === 0 ? <p>There are no payments for this date.</p> : (
            <div className="scroll"><table><thead><tr><th>Receipt</th><th>Student</th><th>Amount</th><th>Time</th></tr></thead>
              <tbody>{data.payments.map((p) => <tr key={p.id}><td>{p.receiptNo}</td><td>{p.studentName}</td><td>{taka(p.amount)}</td><td>{dt(p.receivedAt)}</td></tr>)}</tbody></table></div>
          )}
          <h3>Reversal ({data.reversals.length})</h3>
          {data.reversals.length === 0 ? <p>There are no reversals for this date.</p> : (
            <div className="scroll"><table><thead><tr><th>Receipt</th><th>Student</th><th>Amount</th><th>Reversed At</th><th>Reason</th></tr></thead>
              <tbody>{data.reversals.map((r) => <tr key={r.id}><td>{r.receiptNo}</td><td>{r.studentName}</td><td>{taka(r.amount)}</td><td>{dt(r.reversedAt)}</td><td>{r.reason}</td></tr>)}</tbody></table></div>
          )}
        </>
      )}
    </section>
  );
}
