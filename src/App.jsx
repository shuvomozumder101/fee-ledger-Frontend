import { useEffect, useState } from 'react';
import { api } from './api';
import { Notice, useLoad } from './ui.jsx';
import Setup from './Setup.jsx';
import Admission from './Admission.jsx';
import { StudentList, StudentDetail } from './Students.jsx';
import Collections from './Collections.jsx';

const TABS = [['students', 'Student List'], ['admission', 'Admission'], ['collections', 'Daily Collections'], ['setup', 'Setup (admin)']];

export default function App() {
  const [tab, setTab] = useState('students');
  const [studentId, setStudentId] = useState(null);
  const [branchId, setBranchId] = useState(() => { try { return localStorage.getItem('branchId') || ''; } catch { return ''; } });
  const branches = useLoad(() => api('/branches'), []);
  const list = branches.data || [];
  const branch = list.find((b) => b.id === branchId) || null;

  useEffect(() => {
    if (!branch && list.length) setBranchId(list[0].id);
  }, [list, branch]);
  useEffect(() => { try { if (branchId) localStorage.setItem('branchId', branchId); } catch { /* ignore */ } }, [branchId]);

  const open = (id) => { setStudentId(id); setTab('students'); };
  const go = (t) => { setTab(t); setStudentId(null); };

const handleBranchSelect = (val) => {
    if (!val) {
      go('setup');
      return;
    }
    setBranchId(val);
  };

  return (
    <div className="app">
      <header>
        <h1>Student Fee and Due Ledger</h1>
        <label className="branch">Branch:&nbsp;
          <select
            value={branchId}
            onChange={(e) => handleBranchSelect(e.target.value)}
            onClick={() => { if (list.length === 0) go('setup'); }}
          >
            {list.length === 0 && <option value="">—add branch —</option>}
            {list.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        </label>
      </header>
      <nav>
        {TABS.map(([k, label]) => (
          <button key={k} className={tab === k ? 'active' : ''} onClick={() => go(k)}>{label}</button>
        ))}
      </nav>
      <main>
        {branches.error && <Notice n={{ type: 'error', text: branches.error }} />}
        {!branch && tab !== 'setup' && !branches.loading && !branches.error && (
          <Notice n={{ type: 'info', text: 'Please add a branch first in the Setup(admin) section.' }} />
        )}
        {tab === 'setup' && <Setup branches={list} reloadBranches={branches.reload} />}
        {tab === 'admission' && branch && <Admission branch={branch} onOpen={open} />}
        {tab === 'students' && !studentId && <StudentList onOpen={setStudentId} />}
        {tab === 'students' && studentId && branch && <StudentDetail id={studentId} branch={branch} onBack={() => setStudentId(null)} />}
        {tab === 'collections' && branch && <Collections branch={branch} />}
      </main>
    </div>
  );
}
