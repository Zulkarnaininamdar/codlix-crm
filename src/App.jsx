import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './auth/AuthContext.jsx'
import { LeadsProvider } from './context/LeadsContext.jsx'
import { ConfirmProvider } from './components/common/ConfirmProvider.jsx'
import LoginPage from './components/LoginPage.jsx'
import AppLayout from './components/layout/AppLayout.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Leads from './pages/Leads.jsx'
import LeadNew from './pages/LeadNew.jsx'
import LeadDetails from './pages/LeadDetails.jsx'
import FollowUps from './pages/FollowUps.jsx'
import Meetings from './pages/Meetings.jsx'
import Companies from './pages/Companies.jsx'
import CompanyDetails from './pages/CompanyDetails.jsx'
import Contacts from './pages/Contacts.jsx'
import Proposals from './pages/Proposals.jsx'
import ProposalNew from './pages/ProposalNew.jsx'
import ProposalDetails from './pages/ProposalDetails.jsx'
import WebsiteLeads from './pages/WebsiteLeads.jsx'
import Clients from './pages/Clients.jsx'
import ClientDetails from './pages/ClientDetails.jsx'
import Projects from './pages/Projects.jsx'
import ProjectNew from './pages/ProjectNew.jsx'
import ProjectDetails from './pages/ProjectDetails.jsx'
import Tasks from './pages/Tasks.jsx'
import Employees from './pages/Employees.jsx'
import EmployeeDetails from './pages/EmployeeDetails.jsx'
import SalesExecutives from './pages/SalesExecutives.jsx'
import Reports from './pages/Reports.jsx'
import SocialMediaLayout from './components/social/SocialMediaLayout.jsx'
import SocialOverview from './pages/social/SocialOverview.jsx'
import SocialPosts from './pages/social/SocialPosts.jsx'
import SocialPlanner from './pages/social/SocialPlanner.jsx'
import SocialCalendar from './pages/social/SocialCalendar.jsx'
import SocialAiStudio from './pages/social/SocialAiStudio.jsx'
import SocialRecommendations from './pages/social/SocialRecommendations.jsx'
import Placeholder from './pages/Placeholder.jsx'
import Profile from './pages/Profile.jsx'
import InsightsAnalytics from './pages/insights/InsightsAnalytics.jsx'
import InsightsSEO from './pages/insights/InsightsSEO.jsx'
import InsightsPerformance from './pages/insights/InsightsPerformance.jsx'
import InsightsIntegrations from './pages/insights/InsightsIntegrations.jsx'
import HRDashboard from './pages/hr/HRDashboard.jsx'
import SalesTracker from './pages/SalesTracker.jsx'
import CompanyCalendar from './pages/CompanyCalendar.jsx'
import LeadFinderDashboard from './pages/leadfinder/LeadFinderDashboard.jsx'
import LeadFinderDiscover from './pages/leadfinder/LeadFinderDiscover.jsx'
import LeadFinderLeads from './pages/leadfinder/LeadFinderLeads.jsx'
import LeadFinderLeadDetail from './pages/leadfinder/LeadFinderLeadDetail.jsx'
import LeadFinderSettings from './pages/leadfinder/LeadFinderSettings.jsx'
import CallingDashboard from './pages/calling/CallingDashboard.jsx'
import CallingHistory from './pages/calling/CallingHistory.jsx'
import CallingAdminReport from './pages/calling/CallingAdminReport.jsx'
import FinanceOverview from './pages/finance/FinanceOverview.jsx'
import FinanceTransactions from './pages/finance/FinanceTransactions.jsx'
import FinanceSalaries from './pages/finance/FinanceSalaries.jsx'
import './App.css'

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
      <ConfirmProvider>
        <LeadsProvider>
        <Routes>
          <Route path="/" element={<LoginPage />} />

          <Route element={<AppLayout />}>
            <Route path="/dashboard" element={<Dashboard />} />

            <Route path="/leads" element={<Leads />} />
            <Route path="/leads/new" element={<LeadNew />} />
            <Route path="/leads/:id" element={<LeadDetails />} />

            <Route path="/companies" element={<Companies />} />
            <Route path="/companies/:id" element={<CompanyDetails />} />

            <Route path="/contacts" element={<Contacts />} />

            <Route path="/follow-ups" element={<FollowUps />} />
            <Route path="/meetings" element={<Meetings />} />
            <Route path="/calendar" element={<CompanyCalendar />} />
            <Route path="/sales-tracker" element={<SalesTracker />} />
            <Route path="/hr" element={<HRDashboard />} />

            <Route path="/leadfinder" element={<LeadFinderDashboard />} />
            <Route path="/leadfinder/discover" element={<LeadFinderDiscover />} />
            <Route path="/leadfinder/leads" element={<LeadFinderLeads />} />
            <Route path="/leadfinder/leads/:id" element={<LeadFinderLeadDetail />} />
            <Route path="/leadfinder/settings" element={<LeadFinderSettings />} />

            <Route path="/calling" element={<CallingDashboard />} />
            <Route path="/calling/history" element={<CallingHistory />} />
            <Route path="/calling/admin-report" element={<CallingAdminReport />} />

            <Route path="/proposals" element={<Proposals />} />
            <Route path="/proposals/new" element={<ProposalNew />} />
            <Route path="/proposals/:id" element={<ProposalDetails />} />

            <Route path="/website-leads" element={<WebsiteLeads />} />
            <Route path="/clients" element={<Clients />} />
            <Route path="/clients/:id" element={<ClientDetails />} />

            <Route path="/finance" element={<FinanceOverview />} />
            <Route path="/finance/transactions" element={<FinanceTransactions />} />
            <Route path="/finance/salaries" element={<FinanceSalaries />} />

            <Route path="/projects" element={<Projects />} />
            <Route path="/projects/new" element={<ProjectNew />} />
            <Route path="/projects/:id" element={<ProjectDetails />} />

            <Route path="/tasks" element={<Tasks />} />

            <Route path="/employees" element={<Employees />} />
            <Route path="/employees/:id" element={<EmployeeDetails />} />

            <Route path="/team/sales-executives" element={<SalesExecutives />} />

            <Route path="/insights/analytics" element={<InsightsAnalytics />} />
            <Route path="/insights/seo" element={<InsightsSEO />} />
            <Route path="/insights/performance" element={<InsightsPerformance />} />
            <Route path="/insights/integrations" element={<InsightsIntegrations />} />

            <Route path="/reports" element={<Reports />} />

            <Route path="/marketing/campaigns" element={<Placeholder title="Campaigns" />} />
            <Route path="/marketing/social" element={<SocialMediaLayout />}>
              <Route index element={<SocialOverview />} />
              <Route path="posts" element={<SocialPosts />} />
              <Route path="planner" element={<SocialPlanner />} />
              <Route path="calendar" element={<SocialCalendar />} />
              <Route path="ai" element={<SocialAiStudio />} />
              <Route path="recommendations" element={<SocialRecommendations />} />
            </Route>
            <Route path="/marketing/analytics" element={<Placeholder title="Analytics" />} />
            <Route path="/profile" element={<Profile />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </LeadsProvider>
      </ConfirmProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
