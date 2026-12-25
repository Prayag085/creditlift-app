import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  TrendingUp,
  ArrowRight,
  Sparkles,
  ShieldCheck,
  Gauge,
  Wallet,
  BrainCircuit,
} from 'lucide-react';
import { useCredit } from '../context/CreditContext.jsx';
import Modal from '../components/common/Modal.jsx';

const BENEFITS = [
  {
    icon: Gauge,
    title: 'Credit Health & Utilization',
    desc: 'Track overall and per-card utilization with clear educational guidelines.',
  },
  {
    icon: Wallet,
    title: 'Smart Repayment Plans',
    desc: 'Compare Conservative, Balanced, and Aggressive plans that fit your budget.',
  },
  {
    icon: BrainCircuit,
    title: 'ML Credit Risk Insights',
    desc: 'Run Random Forest risk classification with probability and feature explanations.',
  },
  {
    icon: ShieldCheck,
    title: 'Privacy-First by Design',
    desc: 'Financial profile and planning tools stay strictly inside your browser.',
  },
];

export default function LandingPage() {
  const navigate = useNavigate();
  const { loadDemoData, hasProfile } = useCredit();
  const [infoModal, setInfoModal] = useState(null);

  const handleExploreDemo = () => {
    loadDemoData();
    navigate('/dashboard');
  };

  return (
    <div className="landing-page">
      {/* Simple Navigation Bar */}
      <header className="landing-nav">
        <div className="landing-container landing-nav-inner">
          <Link to="/" className="landing-brand">
            <div className="brand-mark">
              <TrendingUp size={19} strokeWidth={2.5} />
            </div>
            <span className="landing-brand-name">CreditLift</span>
          </Link>

          <div className="landing-nav-actions">
            <Link to="/dashboard" className="landing-nav-link landing-nav-dashboard">
              Dashboard
            </Link>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handleExploreDemo}
            >
              <Sparkles size={14} />
              Explore Demo
            </button>
          </div>
        </div>
      </header>

      {/* Compact Hero Section */}
      <main className="hero-section hero-compact">
        <div className="landing-container hero-grid">
          <div>
            <h1 className="hero-title">
              Take Control of Your{' '}
              <span className="hero-title-accent">Credit Health</span>
            </h1>
            <p className="hero-desc">
              CreditLift helps you understand your credit health, plan affordable repayments,
              and make smarter financial decisions—all in one clean, transparent platform.
            </p>
            <div className="hero-actions">
              <button
                type="button"
                className="btn btn-primary btn-lg"
                onClick={handleExploreDemo}
              >
                <Sparkles size={16} />
                Explore Demo
              </button>
              <Link
                to={hasProfile ? '/dashboard' : '/profile'}
                className="btn btn-secondary btn-lg"
              >
                Get Started
                <ArrowRight size={17} />
              </Link>
            </div>
          </div>

          {/* Compact Summary Visual */}
          <div className="hero-preview-card" aria-label="Platform benefits summary">
            <div className="hero-preview-header" style={{ paddingBottom: 12 }}>
              <div>
                <div className="hero-preview-label">Smart Credit Planning</div>
                <div className="hero-preview-title">One Complete Toolkit</div>
              </div>
              <span
                className="badge"
                style={{ background: 'rgba(13, 148, 136, 0.22)', color: '#5eead4' }}
              >
                Ready to Use
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {BENEFITS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="hero-mini-stat"
                    style={{ display: 'flex', alignItems: 'flex-start', gap: 12, padding: '12px 14px' }}
                  >
                    <div
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: 9,
                        background: 'rgba(255, 255, 255, 0.1)',
                        color: '#5eead4',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <Icon size={17} />
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 13.5, fontWeight: 700, color: '#ffffff' }}>
                        {item.title}
                      </div>
                      <div style={{ fontSize: 12, color: 'rgba(248,250,252,0.7)', marginTop: 2, lineHeight: 1.45 }}>
                        {item.desc}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </main>

      {/* Minimal Footer */}
      <footer className="landing-footer-minimal">
        <div className="landing-container landing-footer-minimal-inner">
          <span>© {new Date().getFullYear()} CreditLift · Smart Credit Recovery &amp; Financial Planning</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
            <button type="button" className="footer-link-btn" onClick={() => setInfoModal('about')}>
              About
            </button>
            <button type="button" className="footer-link-btn" onClick={() => setInfoModal('privacy')}>
              Privacy
            </button>
            <button type="button" className="footer-link-btn" onClick={() => setInfoModal('disclaimer')}>
              Disclaimer
            </button>
          </div>
        </div>
      </footer>

      <Modal
        isOpen={Boolean(infoModal)}
        title={
          infoModal === 'about'
            ? 'About CreditLift'
            : infoModal === 'privacy'
              ? 'Privacy Notice'
              : 'Educational Disclaimer'
        }
        onClose={() => setInfoModal(null)}
        footer={
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setInfoModal(null)}>
            Close
          </button>
        }
      >
        {infoModal === 'about' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <p>
              <strong>CreditLift – Smart Credit Recovery &amp; Financial Planning Platform</strong>{' '}
              helps individuals understand credit utilization, debt-to-income balance, repayment
              affordability, credit report hygiene, and ML-based credit-risk patterns.
            </p>
            <p>
              Transparent local calculations combine with a trained Random Forest classification
              service so every insight remains clear and explainable.
            </p>
          </div>
        )}
        {infoModal === 'privacy' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <p>
              CreditLift stores your financial profile, recovery checklist, and monthly progress
              snapshots locally in your browser using <code>localStorage</code>.
            </p>
            <p>
              It does not connect to credit bureaus or ask for sensitive identity credentials such
              as PAN, Aadhaar, SSN, card numbers, or banking passwords. You can clear saved data
              anytime from Financial Profile using &ldquo;Reset All Data&rdquo;.
            </p>
          </div>
        )}
        {infoModal === 'disclaimer' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <p>
              CreditLift is an educational financial planning platform. It is <strong>not</strong>{' '}
              affiliated with CIBIL, Experian, Equifax, CRIF, or any bank or lender.
            </p>
            <p>
              Neither the rule-based analyzer nor the trained Random Forest model reproduces
              official credit bureau scoring algorithms, predicts live credit scores, or guarantees
              loan approvals.
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}
