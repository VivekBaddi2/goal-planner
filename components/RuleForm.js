'use client';

import { useState } from 'react';
import { addRule } from '@/app/actions';
import { ALLOWED, RESPONSES, TRIGGERS } from '@/lib/rules';

export default function RuleForm({ dailies }) {
  const [trigger, setTrigger] = useState('running_late');
  const [response, setResponse] = useState('move');
  const needsBackup = response === 'move' || trigger === 'not_started';
  return (
    <form action={addRule} className="card grid gap-3 sm:grid-cols-2">
      <h2 className="text-lg font-bold sm:col-span-2">New rule</h2>
      <label className="label">If this happens
        <select name="trigger" className="field" value={trigger} onChange={(e) => { setTrigger(e.target.value); setResponse(ALLOWED[e.target.value][0]); }}>
          {Object.entries(TRIGGERS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </label>
      <label className="label">Then
        <select name="response" className="field" value={response} onChange={(e) => setResponse(e.target.value)}>
          {ALLOWED[trigger].map((k) => <option key={k} value={k}>{RESPONSES[k]}</option>)}
        </select>
      </label>
      {trigger !== 'sick_travel' && trigger !== 'finished_early' && (
        <label className="label">Applies to
          <select name="goalId" className="field">
            <option value="">Every action</option>
            {dailies.map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}
          </select>
        </label>
      )}
      {trigger === 'not_started' && <label className="label">Not started by<input type="time" name="notStartedBy" required className="field" /></label>}
      {needsBackup && <label className="label">Backup time{trigger === 'not_started' && ' (optional)'}<input type="time" name="backupTime" required={response === 'move'} className="field" /></label>}
      <button className="btn-primary sm:col-span-2">Save rule</button>
      <p className="text-muted sm:col-span-2">A new rule replaces one with the same “if” and target.</p>
    </form>
  );
}
