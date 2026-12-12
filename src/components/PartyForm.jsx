import { useEffect, useState } from 'react';
import { Modal, Field, Segmented, useConfirm } from './ui';
import { saveParty, deleteParty, partyInUse, phoneProblem } from '../lib/db';
import { gstinProblem } from '../lib/gst';
import { useToast } from '../context/ToastContext';
import { useData } from '../context/DataContext';

const blank = { name: '', phone: '', email: '', address: '', gstin: '', type: 'both', openingBalance: '', obSide: 'receive', notes: '' };

export default function PartyForm({ open, onClose, party, defaultType = 'both', initialName = '' }) {
  const toast = useToast();
  const [f, setF] = useState(blank);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirmDialog, confirm] = useConfirm();
  const data = useData();
  // A party with no bills, payments or repairs can be removed from here (#15).
  const canRemove = Boolean(party?.id) && data.can('parties.delete') && !partyInUse(party.id, data.raw);
  const phoneErr = phoneProblem(f.phone);
  const gstinErr = gstinProblem(f.gstin);

  useEffect(() => {
    if (!open) return;
    setError('');
    if (party) {
      const ob = Number(party.openingBalance) || 0;
      setF({ ...blank, ...party, openingBalance: ob ? Math.abs(ob) : '', obSide: ob < 0 ? 'pay' : 'receive' });
    } else setF({ ...blank, type: defaultType, name: initialName });
  }, [open, party, defaultType]); // eslint-disable-line react-hooks/exhaustive-deps -- name is only a starting value

  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target ? e.target.value : e }));

  const submit = async (e) => {
    e.preventDefault();
    if (!f.name.trim()) return setError('Name is required.');
    if (phoneErr) return setError(`Phone: ${phoneErr}`);
    if (gstinErr) return setError(`GSTIN: ${gstinErr}`);
    if (Number(f.openingBalance) < 0) return setError('Opening balance cannot be negative. Choose "To pay" instead.');
    setBusy(true);
    try {
      const ob = (Number(f.openingBalance) || 0) * (f.obSide === 'pay' ? -1 : 1);
      const id = await saveParty({ ...f, openingBalance: ob, id: party?.id });
      toast(party ? 'Party updated' : 'Party added');
      onClose({ id, name: f.name.trim(), phone: f.phone.trim(), address: f.address.trim() });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    const ok = await confirm({ title: `Delete ${party.name}?`, message: 'This party has no bills or payments. Deleting cannot be undone.', confirmText: 'Delete', danger: true });
    if (!ok) return;
    setBusy(true);
    try {
      await deleteParty(party.id, party.name, data.raw);
      toast('Party deleted');
      onClose({ deleted: true, id: party.id });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={() => onClose(null)} title={party ? 'Edit party' : 'New party'}>
      <form onSubmit={submit} className="stack" noValidate>
        <Field label="Party type">
          <Segmented
            label="Party type"
            value={f.type}
            onChange={set('type')}
            options={[
              { value: 'both', label: 'Buy & Sell' },
              { value: 'supplier', label: 'Supplier' },
              { value: 'customer', label: 'Customer' },
              { value: 'repairer', label: 'Repairer' },
            ]}
          />
        </Field>
        <div className="form-grid">
          <Field label="Name" required>
            <input className="input" value={f.name} onChange={set('name')} autoFocus />
          </Field>
          <Field label="Phone">
            <input className="input" value={f.phone} onChange={set('phone')} inputMode="tel" maxLength={16} />
            {f.phone && phoneErr && <div className="small warn-text">{phoneErr}</div>}
          </Field>
          <Field label="E-mail">
            <input className="input" value={f.email} onChange={set('email')} type="email" />
          </Field>
          <Field label="GSTIN">
            <input className="input" value={f.gstin} onChange={(e) => setF((p) => ({ ...p, gstin: e.target.value.toUpperCase() }))} maxLength={15} />
            {f.gstin && gstinErr && <div className="small warn-text">{gstinErr}</div>}
          </Field>
        </div>
        <Field label="Address">
          <textarea className="textarea" rows={2} value={f.address} onChange={set('address')} />
        </Field>
        <div className="form-grid">
          <Field label="Opening balance (₹)">
            <input className="input num" type="number" min="0" step="0.01" value={f.openingBalance} onChange={set('openingBalance')} />
          </Field>
          <Field label="Opening balance is">
            <select className="select" value={f.obSide} onChange={set('obSide')}>
              <option value="receive">To receive (they owe us)</option>
              <option value="pay">To pay (we owe them)</option>
            </select>
          </Field>
        </div>
        <Field label="Notes">
          <input className="input" value={f.notes} onChange={set('notes')} />
        </Field>
        {error && <div className="form-error">{error}</div>}
        <div className="modal-foot" style={{ marginTop: 0 }}>
          {canRemove && <button type="button" className="btn btn-ghost" style={{ marginRight: 'auto', color: 'var(--color-status-urgent)' }} onClick={remove} disabled={busy}>Delete party</button>}
          <button type="button" className="btn btn-ghost" onClick={() => onClose(null)}>Cancel</button>
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save party'}</button>
        </div>
      </form>
      {confirmDialog}
    </Modal>
  );
}
