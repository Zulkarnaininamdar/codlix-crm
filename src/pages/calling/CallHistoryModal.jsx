import Modal from '../../components/common/Modal.jsx'
import Badge from '../../components/common/Badge.jsx'
import { useApi } from '../../hooks/useApi.js'
import { CATEGORY_TONE_BY_OUTCOME, fmtDateTime } from './callingHelpers.js'

function CallHistoryModal({ open, onClose, lead }) {
  const { data, loading, error } = useApi(open && lead ? `/calling/leads/${lead.id}/calls` : null, { enabled: Boolean(open && lead) })

  return (
    <Modal open={open} onClose={onClose} title={lead ? `Call history · ${lead.company}` : 'Call history'} width={560}>
      {loading && <p className="calling-note">Loading…</p>}
      {error && <p className="calling-note calling-note--error">Could not load call history. {error.message}</p>}
      {!loading && data?.length === 0 && <p className="calling-note">No calls logged yet for this lead.</p>}
      {data?.map((call) => (
        <div key={call.id} className="calling-card" style={{ padding: '0.9rem 1rem' }}>
          <div className="calling-progress-head">
            <Badge tone={CATEGORY_TONE_BY_OUTCOME[call.outcome] || 'neutral'}>{call.outcome}</Badge>
            <span className="calling-note" style={{ margin: 0, background: 'none', border: 'none', padding: 0 }}>{fmtDateTime(call.calledAt)}</span>
          </div>
          {call.durationSeconds != null && <p style={{ margin: 0, fontSize: '0.82rem', color: '#6b6b73' }}>Duration: {Math.round(call.durationSeconds / 60)} min</p>}
          {call.followUpDate && <p style={{ margin: 0, fontSize: '0.82rem', color: '#6b6b73' }}>Follow-up: {call.followUpDate}</p>}
          {call.notes && <p style={{ margin: 0, fontSize: '0.84rem' }}>{call.notes}</p>}
        </div>
      ))}
    </Modal>
  )
}

export default CallHistoryModal
