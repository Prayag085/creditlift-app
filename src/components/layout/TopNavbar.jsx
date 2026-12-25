import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Menu,
  Bell,
  Sparkles,
  AlertTriangle,
  Info,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { useCredit } from '../../context/CreditContext.jsx';
import { getInitials } from '../../utils/formatters.js';

export default function TopNavbar({ title, subtitle, onOpenMobileMenu }) {
  const {
    profile,
    hasProfile,
    isDemo,
    notifications,
    notificationsRead,
    unreadNotificationCount,
    markAllNotificationsRead,
  } = useCredit();

  const [notifOpen, setNotifOpen] = useState(false);
  const popoverRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getNotifIcon = (tone) => {
    switch (tone) {
      case 'danger':
        return <XCircle size={16} style={{ color: 'var(--color-red-600)', flexShrink: 0, marginTop: 2 }} />;
      case 'warning':
        return <AlertTriangle size={16} style={{ color: 'var(--color-amber-600)', flexShrink: 0, marginTop: 2 }} />;
      case 'success':
        return <CheckCircle2 size={16} style={{ color: 'var(--color-green-600)', flexShrink: 0, marginTop: 2 }} />;
      default:
        return <Info size={16} style={{ color: 'var(--color-blue-600)', flexShrink: 0, marginTop: 2 }} />;
    }
  };

  return (
    <header className="top-navbar">
      <div className="navbar-left">
        <button
          type="button"
          className="mobile-menu-btn"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
        >
          <Menu size={20} />
        </button>
        <div className="page-heading-group">
          <h1 className="page-title">{title}</h1>
          {subtitle && <p className="page-subtitle">{subtitle}</p>}
        </div>
      </div>

      <div className="navbar-right">
        {isDemo && (
          <div className="demo-indicator" title="Viewing illustrative demonstration data">
            <Sparkles size={13} />
            <span className="demo-indicator-text">Demo Mode · Sample Data</span>
          </div>
        )}

        <div className="popover-anchor" ref={popoverRef}>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setNotifOpen((prev) => !prev)}
            aria-label="Notifications"
          >
            <Bell size={18} />
            {unreadNotificationCount > 0 && <span className="notification-dot" />}
          </button>

          {notifOpen && (
            <div className="popover-panel">
              <div className="popover-header">
                <strong style={{ fontSize: 13.5, color: 'var(--color-navy-900)' }}>
                  Alerts & Insights
                </strong>
                {unreadNotificationCount > 0 && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={markAllNotificationsRead}
                    style={{ fontSize: 11.5, padding: '3px 8px' }}
                  >
                    Mark all read
                  </button>
                )}
              </div>
              <div className="popover-list">
                {notifications.map((n) => {
                  const isRead = notificationsRead.includes(n.id);
                  return (
                    <div
                      key={n.id}
                      className="popover-item"
                      style={{
                        cursor: 'pointer',
                        background: isRead ? 'transparent' : 'var(--color-blue-50)',
                      }}
                      onClick={() => {
                        setNotifOpen(false);
                        navigate(n.link);
                      }}
                    >
                      {getNotifIcon(n.tone)}
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--color-navy-900)' }}>
                          {n.title}
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--color-text-secondary)', marginTop: 2 }}>
                          {n.body}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <Link to="/profile" className="profile-chip" title="Open Financial Profile">
          <div className="profile-avatar">
            {hasProfile ? getInitials(profile.fullName) : 'CL'}
          </div>
          <div className="profile-chip-meta">
            <span className="profile-chip-name">
              {hasProfile
                ? profile.fullName?.trim() || 'My Profile'
                : 'Set Up Profile'}
            </span>
            <span className="profile-chip-role">
              {isDemo ? 'Demo Account' : hasProfile ? 'Saved Locally' : 'Get Started'}
            </span>
          </div>
        </Link>
      </div>
    </header>
  );
}
