import {
  DashboardIcon,
  LeadsIcon,
  FollowupsIcon,
  MeetingsIcon,
  ProposalsIcon,
  ProjectsIcon,
  GlobeIcon,
  ClientsIcon,
  EmployeesIcon,
  SocialIcon,
  AnalyticsIcon,
  InstagramIcon,
  NoteIcon,
  CalendarIcon,
  SearchIcon,
  TrendUpIcon,
  SettingsIcon,
  PhoneIcon,
  BudgetIcon,
} from '../icons/Icons.jsx'

export const navConfig = [
  { type: 'link', label: 'Dashboard', path: '/dashboard', icon: DashboardIcon },
  { type: 'link', label: 'Leads', path: '/leads', icon: LeadsIcon },
  { type: 'link', label: 'Follow-ups', path: '/follow-ups', icon: FollowupsIcon },
  { type: 'link', label: 'Meetings', path: '/meetings', icon: MeetingsIcon },
  { type: 'link', label: 'Calendar', path: '/calendar', icon: CalendarIcon },
  { type: 'link', label: 'Proposals', path: '/proposals', icon: ProposalsIcon },
  { type: 'link', label: 'Sales Tracker', path: '/sales-tracker', icon: TrendUpIcon },
]

// Calling and Lead Finder AI are for sales managers only; executives don't see them.
const managerToolsNavConfig = [
  {
    type: 'group',
    label: 'Calling',
    icon: PhoneIcon,
    children: [
      { label: 'Calling Dashboard', path: '/calling', icon: PhoneIcon, end: true },
      { label: 'My Calling History', path: '/calling/history', icon: FollowupsIcon },
    ],
  },
  {
    type: 'group',
    label: 'Lead Finder AI',
    icon: SearchIcon,
    children: [
      { label: 'Overview', path: '/leadfinder', icon: SearchIcon, end: true },
      { label: 'Discover Leads', path: '/leadfinder/discover', icon: SearchIcon },
      { label: 'All Leads', path: '/leadfinder/leads', icon: LeadsIcon },
      { label: 'Settings', path: '/leadfinder/settings', icon: SettingsIcon },
    ],
  },
]

// Projects, clients and website enquiries are managed by sales managers only.
export const salesManagerNavConfig = [
  ...navConfig,
  ...managerToolsNavConfig,
  { type: 'link', label: 'Calling Reports', path: '/calling/admin-report', icon: PhoneIcon },
  { type: 'link', label: 'Projects', path: '/projects', icon: ProjectsIcon },
  { type: 'link', label: 'Website Leads', path: '/website-leads', icon: GlobeIcon },
  { type: 'link', label: 'Clients', path: '/clients', icon: ClientsIcon },
  {
    type: 'group',
    label: 'Finance',
    icon: BudgetIcon,
    children: [
      { label: 'Overview', path: '/finance', icon: AnalyticsIcon, end: true },
      { label: 'Expenses & Income', path: '/finance/transactions', icon: BudgetIcon },
      { label: 'Salaries', path: '/finance/salaries', icon: EmployeesIcon },
    ],
  },
  {
    type: 'group',
    label: 'Website Insights',
    icon: AnalyticsIcon,
    children: [
      { label: 'Analytics', path: '/insights/analytics', icon: AnalyticsIcon },
      { label: 'SEO', path: '/insights/seo', icon: SearchIcon },
      { label: 'Performance', path: '/insights/performance', icon: TrendUpIcon },
      { label: 'Integrations', path: '/insights/integrations', icon: SettingsIcon },
    ],
  },
  { type: 'link', label: 'Team', path: '/team/sales-executives', icon: EmployeesIcon },
]

// HR is its own area, separate from Sales and Social: a dedicated hr-manager login,
// confined to /hr by AppLayout, the same way Social Media is confined to /marketing/social.
export const hrManagerNavConfig = [
  { type: 'link', label: 'HR Dashboard', path: '/hr', icon: EmployeesIcon },
]

export const socialManagerNavConfig = [
  {
    type: 'group',
    label: 'Social Media',
    icon: SocialIcon,
    children: [
      { label: 'Overview', path: '/marketing/social', icon: AnalyticsIcon, end: true },
      { label: 'Posts', path: '/marketing/social/posts', icon: InstagramIcon },
      { label: 'Content Planner', path: '/marketing/social/planner', icon: NoteIcon },
      { label: 'Calendar', path: '/marketing/social/calendar', icon: CalendarIcon },
      { label: 'AI Studio', path: '/marketing/social/ai', icon: AnalyticsIcon },
      { label: 'AI Recommendations', path: '/marketing/social/recommendations', icon: TrendUpIcon },
    ],
  },
]
