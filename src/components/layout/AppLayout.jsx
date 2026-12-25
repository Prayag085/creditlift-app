import React, { useState } from 'react';
import Sidebar from './Sidebar.jsx';
import TopNavbar from './TopNavbar.jsx';
import { useCredit } from '../../context/CreditContext.jsx';

export default function AppLayout({ title, subtitle, children }) {
  const { preferences, updatePreferences } = useCredit();
  const [mobileOpen, setMobileOpen] = useState(false);

  const collapsed = Boolean(preferences.sidebarCollapsed);

  const toggleCollapse = () => {
    updatePreferences({ sidebarCollapsed: !collapsed });
  };

  return (
    <div className={`app-shell ${collapsed ? 'sidebar-collapsed' : ''}`}>
      <Sidebar
        collapsed={collapsed}
        onToggleCollapse={toggleCollapse}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />
      <div className="main-area">
        <TopNavbar
          title={title}
          subtitle={subtitle}
          onOpenMobileMenu={() => setMobileOpen(true)}
        />
        <main className="page-container fade-in">{children}</main>
        <footer className="page-footer">
          <span>
            <strong>CreditLift</strong> · Smart credit recovery &amp; financial planning platform.
          </span>
          <span>Data stored only in your browser · Not affiliated with CIBIL or any credit bureau.</span>
        </footer>
      </div>
    </div>
  );
}
