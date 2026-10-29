import { Link } from 'react-router-dom'
import PageHeader from '../../components/common/PageHeader.jsx'
import KpiCard from '../../components/dashboard/KpiCard.jsx'
import { useApi } from '../../hooks/useApi.js'
import { LeadsIcon, SearchIcon, FollowupsIcon, ContactsIcon, MeetingsIcon, ProposalsIcon, SalesIcon, TrendUpIcon } from '../../components/icons/Icons.jsx'
import '../../components/common/PageHeader.css'
import '../../components/common/Button.css'
import './leadfinder.css'

function LeadFinderDashboard() {
  const { data, error, loading } = useApi('/leadgen/dashboard')
  const m = data || {}

  const kpis = [
    { label: 'Total Discovered', value: m.totalDiscovered ?? 0, icon: SearchIcon, accent: '#6448f4' },
    { label: 'Unique Leads', value: m.uniqueLeads ?? 0, icon: LeadsIcon, accent: '#9261ee' },
    { label: 'High Priority', value: m.highPriorityLeads ?? 0, icon: TrendUpIcon, accent: '#1baf7a' },
    { label: 'Verified Qualified', value: m.verifiedQualifiedLeads ?? 0, icon: FollowupsIcon, accent: '#eda100' },
    { label: 'Contacted', value: m.contactedLeads ?? 0, icon: ContactsIcon, accent: '#2a78d6' },
    { label: 'Meetings Booked', value: m.meetingsBooked ?? 0, icon: MeetingsIcon, accent: '#eb6834' },
    { label: 'Proposals Sent', value: m.proposalsSent ?? 0, icon: ProposalsIcon, accent: '#4d3bc4' },
    { label: 'Won Deals', value: m.wonDeals ?? 0, icon: SalesIcon, accent: '#1baf7a' },
  ]

  return (
    <div className="leadfinder-page">
      <PageHeader title="Lead Finder AI" subtitle="Discover, qualify and work B2B leads for Codlix Technologies">
        <Link to="/leadfinder/discover" className="btn btn--primary">Discover Leads</Link>
      </PageHeader>

      {error && <p className="leadfinder-note leadfinder-note--error">Could not load metrics. {error.message}</p>}

      <div className="leadfinder-kpis">
        {kpis.map((k) => <KpiCard key={k.label} {...k} />)}
      </div>

      <div className="leadfinder-card">
        <h3>Conversion</h3>
        {loading && !data ? (
          <p className="leadfinder-note">Loading…</p>
        ) : (
          <div className="leadfinder-kpis" style={{ gridTemplateColumns: 'repeat(2, 1fr)' }}>
            <KpiCard label="Lead → Meeting" value={`${m.leadToMeetingConversionRate ?? 0}%`} icon={MeetingsIcon} accent="#6448f4" />
            <KpiCard label="Proposal → Win" value={`${m.proposalToWinConversionRate ?? 0}%`} icon={SalesIcon} accent="#1baf7a" />
          </div>
        )}
        <p>Calculated from your actual Lead Finder records, not a fixed estimate.</p>
      </div>

      <div className="leadfinder-card">
        <h3>Get started</h3>
        <p>Run a discovery search, or import leads you already collected.</p>
        <div className="leadfinder-actions">
          <Link to="/leadfinder/discover" className="btn btn--primary">Discover Leads</Link>
          <Link to="/leadfinder/leads" className="btn btn--secondary">View All Leads</Link>
        </div>
      </div>
    </div>
  )
}

export default LeadFinderDashboard
