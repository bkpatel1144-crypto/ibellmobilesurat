import { useEffect, useMemo, useState } from 'react';
import { Plus, AlertTriangle } from 'lucide-react';
import { useData } from '../context/DataContext';
import { useToast } from '../context/ToastContext';
import { PAYMENT_MODES, money, num, round2 } from '../lib/format';
import { CASH_ACCOUNT, saveBank } from '../lib/db';
import { accountBalances } from '../lib/ledger';
import { Field, Modal } from './ui';

/** Why this mode / account pair can't be saved ('' = fine). UPI, card, bank and cheque money goes to
 *  a bank account - putting it in "Cash in Hand" would make the cash count wrong. */
export function payAccountError(mode, accountId, accounts) {
  if (!mode || mode === 'Cash') return '';
  const banks = accounts.filter((a) => !a.isCash);
  if (!banks.length) return `${mode} money goes into a bank account - add your bank account first (the + button next to Account).`;
  if (!accountId || accountId === CASH_ACCOUNT) return `Choose the bank account the ${mode} money goes into.`;
  return '';
}

/** Payment mode + the account the money goes into / comes out of.
 *  Cash → "Cash in Hand"; any other mode → a bank account (add one right here if there is none).
 *  out: amount leaving the account with this entry (shows a warning when the balance would drop
 *  below ₹0) · prev: what this record already takes out of the same account (when editing). */
export default function PaymentFields({ mode, accountId, onChange, modeLabel = 'Payment mode', out = 0, prev = 0 }) {
  const data = useData();
  const { accounts } = data;
  const banks = useMemo(() => accounts.filter((a) => !a.isCash), [accounts]);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    if (mode === 'Cash' && accountId !== CASH_ACCOUNT) onChange({ mode, accountId: CASH_ACCOUNT });
    if (mode !== 'Cash' && (accountId === CASH_ACCOUNT || !accountId) && banks[0]) onChange({ mode, accountId: banks[0].id });
  }, [mode, accountId, banks, onChange]);

  const list = mode === 'Cash' ? accounts.filter((a) => a.isCash) : banks;
  const problem = payAccountError(mode, accountId, accounts);

  // balance warning: today's balance of the chosen account after this entry
  const balances = useMemo(() => (num(out) > 0 ? accountBalances(accounts, data) : null), [out, accounts, data]);
  const id = accountId || CASH_ACCOUNT;
  const after = balances ? round2((balances.get(id) ?? 0) + num(prev) - num(out)) : 0;
  const low = balances && !problem && after < -0.004;
  const name = accounts.find((a) => a.id === id)?.name || 'Cash in Hand';

  return (
    <>
      <Field label={modeLabel}>
        <select className="select" value={mode} onChange={(e) => onChange({ mode: e.target.value, accountId })}>
          {PAYMENT_MODES.map((m) => (
            <option key={m}>{m}</option>
          ))}
        </select>
      </Field>
      <Field label="Account" hint={problem ? undefined : low ? undefined : mode !== 'Cash' ? 'Bank account for UPI / card / bank / cheque' : undefined}>
        <div className="row" style={{ gap: 6, flexWrap: 'nowrap' }}>
          {list.length ? (
            <select className="select" value={list.some((a) => a.id === id) ? id : ''} onChange={(e) => onChange({ mode, accountId: e.target.value })}>
              {list.map((a) => (
                <option key={a.id} value={a.id}>{a.name}</option>
              ))}
            </select>
          ) : (
            <span className="input muted" style={{ display: 'flex', alignItems: 'center' }}>No bank account yet</span>
          )}
          {mode !== 'Cash' && data.can('banks.add') && (
            <button type="button" className={`btn btn-sm ${banks.length ? 'btn-icon' : 'btn-primary'}`} title="Add a bank account" aria-label="Add a bank account" onClick={() => setAdding(true)}>
              <Plus size={15} />{!banks.length && ' Add bank'}
            </button>
          )}
        </div>
        {problem && <div className="form-error small" role="alert" style={{ marginTop: 6 }}>{problem}</div>}
        {low && (
          <div className="small warn-text" role="status" style={{ marginTop: 6, display: 'flex', gap: 6, alignItems: 'flex-start' }}>
            <AlertTriangle size={14} style={{ flex: 'none', marginTop: 2 }} /> {name} will be {money(after)} after this - check the amount or the account.
          </div>
        )}
      </Field>
      <QuickBank open={adding} onClose={() => setAdding(false)} onSaved={(bid) => bid && onChange({ mode, accountId: bid })} />
    </>
  );
}

/** Small "add bank account" dialog, so a UPI payment never has to wait for a trip to Banks. */
function QuickBank({ open, onClose, onSaved }) {
  const toast = useToast();
  const [f, setF] = useState({ name: '', bankName: '', upiId: '', openingBalance: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const save = async () => {
    if (!f.name.trim()) return setErr('Give the account a name, e.g. "HDFC current" or "Shop UPI".');
    setBusy(true);
    try {
      const id = await saveBank(f);
      toast('Bank account added');
      setF({ name: '', bankName: '', upiId: '', openingBalance: '' });
      setErr('');
      onSaved(id);
      onClose();
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add bank account"
      subtitle="Where your UPI, card and bank payments go"
      size="narrow"
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button type="button" className="btn btn-primary" disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Add account'}</button>
        </>
      }
    >
      <div className="stack">
        <Field label="Account name" required>
          <input className="input" autoFocus value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="e.g. HDFC current / Shop UPI" />
        </Field>
        <Field label="Bank">
          <input className="input" value={f.bankName} onChange={(e) => setF({ ...f, bankName: e.target.value })} placeholder="Optional" />
        </Field>
        <Field label="UPI ID">
          <input className="input" value={f.upiId} onChange={(e) => setF({ ...f, upiId: e.target.value })} placeholder="Optional" />
        </Field>
        <Field label="Balance today (₹)" hint="What is in this account right now - optional">
          <input className="input num" inputMode="decimal" value={f.openingBalance} onChange={(e) => setF({ ...f, openingBalance: e.target.value.replace(/[^\d.-]/g, '') })} />
        </Field>
        {err && <div className="form-error small" role="alert">{err}</div>}
      </div>
    </Modal>
  );
}
