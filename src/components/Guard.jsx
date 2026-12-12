import { ShieldCheck } from 'lucide-react';
import { useData } from '../context/DataContext';
import { PageHeader } from './Layout';
import { Empty } from './ui';

/** Shows the page only if the signed-in member has the permission (owners always do). */
export default function Guard({ perm, owner, title, children }) {
  const { can, me, ready } = useData();
  const allowed = owner ? me.isOwner : can(perm);
  if (allowed) return children;
  // still loading who this person is: don't flash "no access"
  if (!me.known && !ready) {
    return (
      <div className="page">
        <div className="card"><div className="skeleton" style={{ height: 120 }} /></div>
      </div>
    );
  }
  return (
    <div className="page">
      <PageHeader title={title || 'No access'} />
      <div className="card">
        <Empty icon={ShieldCheck} title="You don't have access to this page">
          Ask the shop owner to give you access in Settings → Team.
        </Empty>
      </div>
    </div>
  );
}
