import React from 'react';
import { NavLink, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  UserCheck,
  ShieldAlert,
  Gauge,
  Wallet,
  SlidersHorizontal,
  ListChecks,
  FileSearch,
  TrendingUp,
  Landmark,
  BrainCircuit,
  ChevronLeft,
  ChevronRight,
  Shield,
  Home,
} from 'lucide-react';
import { useCredit } from '../../context/CreditContext.jsx';
import { useCreditMetrics } from '../../hooks/useCreditMetrics.js';

const NAV_GROUPS = [
  {
    label: 'Overview',
    items: [
      { to: '/dashboard', label: 'Credit Dashboard', icon: LayoutDashboard },
      { to: '/profile', label: 'Financial Profile', icon: UserCheck },
    ],
  },
  {
    label: 'Analysis & Planning',
    items: [
      { to: '/analyzer', label: 'Health Analyzer', icon: ShieldAlert, showRiskBadge: true },
      { to: '/utilization', label: 'Utilization Optimizer', icon: Gauge },
      { to: '/repayment', label: 'Repayment Optimizer', icon: Wallet },
      { to: '/simulator', label: 'What-If Simulator', icon: SlidersHorizontal },
      { to: '/ml-risk', label: 'ML Risk Analyzer', icon: BrainCircuit, badgeText: 'ML' },
    ],
  },
  {
    label: 'Action & Readiness',
    items: [
      { to: '/recovery-plan', label: 'Recovery Plan', icon: ListChecks },
      { to: '/report-review', label: 'Report Error Review', icon: FileSearch },
      { to: '/progress', label: 'Progress Tracker', icon: TrendingUp },
      { to: '/loan-readiness', label: 'Loan Readiness', icon: Landmark },
    ],
  },
];

export default function Sidebar({ collapsed, onToggleCollapse, mobileOpen, onCloseMobile }) {
  const { hasProfile } = useCredit();
  const { riskReport } = useCreditMetrics();
  const urgentCount =
    (riskReport?.counts?.critical || 0) + (riskReport?.counts?.high || 0);

  return (
    <>
      <div
        className={`sidebar-backdrop ${mobileOpen ? 'visible' : ''}`}
        onClick={onCloseMobile}
      />
      <aside className={`sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
        <div className="sidebar-header">
          <Link to="/" className="brand-link" onClick={onCloseMobile} title="CreditLift Home">
            <div className="brand-mark">
              <TrendingUp size={18} strokeWidth={2.5} />
            </div>
            {!collapsed && (
              <div className="brand-text">
                <span className="brand-name">CreditLift</span>
                <span className="brand-tagline">Credit Recovery</span>
              </div>
            )}
          </Link>
          {!collapsed && (
            <button
              type="button"
              className="sidebar-collapse-btn"
              onClick={onToggleCollapse}
              title="Collapse sidebar"
              aria-label="Collapse sidebar"
            >
              <ChevronLeft size={16} />
            </button>
          )}
        </div>

        <nav className="sidebar-nav" aria-label="Primary navigation">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              {!collapsed && <div className="nav-group-label">{group.label}</div>}
              <div className="nav-list">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={onCloseMobile}
                      title={collapsed ? item.label : undefined}
                      className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                    >
                      <span className="nav-item-icon">
                        <Icon size={18} />
                      </span>
                      {!collapsed && <span>{item.label}</span>}
                      {!collapsed && item.showRiskBadge && hasProfile && urgentCount > 0 && (
                        <span className="nav-item-badge">{urgentCount}</span>
                      )}
                      {!collapsed && item.badgeText && (
                        <span
                          className="nav-item-badge"
                          style={{ background: 'rgba(13, 148, 136, 0.3)', color: '#5eead4' }}
                        >
                          {item.badgeText}
                        </span>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}

          <div>
            {!collapsed && <div className="nav-group-label">Public</div>}
            <div className="nav-list">
              <NavLink
                to="/"
                onClick={onCloseMobile}
                title={collapsed ? 'Landing Page' : undefined}
                className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
              >
                <span className="nav-item-icon">
                  <Home size={18} />
                </span>
                {!collapsed && <span>Landing Page</span>}
              </NavLink>
            </div>
          </div>
        </nav>

        <div className="sidebar-footer">
          {!collapsed ? (
            <div className="sidebar-phase-card">
              <div className="sidebar-phase-title">
                <Shield size={13} />
                Local + ML Insights
              </div>
              <span>Financial planning runs locally; ML Risk Analyzer uses the trained model API.</span>
            </div>
          ) : (
            <button
              type="button"
              className="sidebar-expand-float"
              onClick={onToggleCollapse}
              title="Expand sidebar"
              aria-label="Expand sidebar"
            >
              <ChevronRight size={16} />
            </button>
          )}
        </div>
      </aside>
    </>
  );
}
