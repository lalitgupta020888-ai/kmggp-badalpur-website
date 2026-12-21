"use client";

import React, { useActionState, useState } from 'react';
import { Container, Form, Button, Alert, Spinner } from 'react-bootstrap';
import Link from 'next/link';

import { ForgotPassword } from '@/components/igrs/admin/AuthPanels';

import { adminRecoveryHint, requestAdminOtp, resetAdminPassword, signIn } from './actions';

const ADMIN_RESET = {
  hint: adminRecoveryHint,
  request: requestAdminOtp,
  reset: resetAdminPassword,
  title: 'Reset Admin Password',
  min: 10,
  idPrefix: 'admin',
};

const NOTICES = [
  {
    icon: 'bi-shield-lock-fill',
    text: 'This portal is restricted to authorised institute staff only.',
  },
  {
    icon: 'bi-eye-slash-fill',
    text: 'Never share your credentials. The institute will never ask for your password.',
  },
  {
    icon: 'bi-clock-history',
    text: 'All login attempts and portal activity are recorded for audit purposes.',
  },
];

export default function AdminLoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [state, formAction, pending] = useActionState(signIn, null);
  const [mode, setMode] = useState('login'); // login | forgot
  const [flash, setFlash] = useState('');

  if (mode === 'forgot') {
    return (
      <div className="auth-wrap">
        <Container>
          <ForgotPassword
            config={ADMIN_RESET}
            onDone={(message, result) => {
              setMode('login');
              setFlash(
                message && result?.username
                  ? `${message} Your admin ID is “${result.username}”.`
                  : message || '',
              );
            }}
          />
        </Container>
      </div>
    );
  }

  return (
    <div className="auth-wrap">
      <Container>
        <div className="auth-card">
          <div className="auth-head">
            <span className="auth-emblem">
              <i className="bi bi-shield-lock-fill" aria-hidden="true" />
            </span>
            <h3 className="h4">Admin Login</h3>
            <p>Restricted access — Km. Mayawati Government Girls Polytechnic, Badalpur</p>
          </div>

          <div className="p-4 p-sm-5">
            <Alert variant="warning" role="status" className="d-flex align-items-start gap-3 border-0 small mb-4">
              <i className="bi bi-exclamation-triangle-fill fs-5 lh-1 mt-1" aria-hidden="true" />
              <span>
                Authorised personnel only. Unauthorised access attempts are logged and may invite
                disciplinary or legal action.
              </span>
            </Alert>

            {flash && !state?.error && (
              <Alert variant="success" role="status" className="d-flex align-items-start gap-3 border-0 small mb-4">
                <i className="bi bi-check-circle-fill fs-5 lh-1 mt-1" aria-hidden="true" />
                <span>{flash}</span>
              </Alert>
            )}

            {state?.error && (
              <Alert variant="danger" role="alert" className="d-flex align-items-start gap-3 border-0 small mb-4">
                <i className="bi bi-x-octagon-fill fs-5 lh-1 mt-1" aria-hidden="true" />
                <span>{state.error}</span>
              </Alert>
            )}

            <Form action={formAction} className="premium-form">
              <Form.Group className="mb-3" controlId="login-admin-id-username">
                <Form.Label>Admin ID / Username</Form.Label>
                <div className="input-icon">
                  <i className="bi bi-person-badge-fill" aria-hidden="true" />
                  <Form.Control
                    type="text"
                    name="username"
                    placeholder="Enter your admin ID"
                    autoComplete="username"
                    required
                  />
                </div>
              </Form.Group>

              <Form.Group className="mb-4" controlId="login-password">
                <Form.Label>Password</Form.Label>
                <div className="input-icon input-icon-action">
                  <i className="bi bi-key-fill" aria-hidden="true" />
                  <Form.Control
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    required
                  />
                  <button
                    type="button"
                    className="input-action"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    title={showPassword ? 'Hide password' : 'Show password'}
                  >
                    <i className={`bi ${showPassword ? 'bi-eye-slash' : 'bi-eye'}`} aria-hidden="true" />
                  </button>
                </div>
              </Form.Group>

              <div className="d-flex justify-content-between align-items-center mb-4">
                <Form.Check
                  type="checkbox"
                  id="admin-remember"
                  label="Keep me signed in"
                  className="mb-0"
                />
                <button
                  type="button"
                  className="link-button small text-decoration-none"
                  style={{ color: 'var(--gold-700)' }}
                  onClick={() => setMode('forgot')}
                >
                  <i className="bi bi-question-circle me-1" aria-hidden="true" />
                  Forgot Password?
                </button>
              </div>

              <Button
                type="submit"
                className="btn-gold w-100 justify-content-center"
                disabled={pending}
              >
                {pending ? (
                  <>
                    <Spinner animation="border" size="sm" />
                    Signing in…
                  </>
                ) : (
                  <>
                    <i className="bi bi-box-arrow-in-right" aria-hidden="true" />
                    Sign In to Dashboard
                  </>
                )}
              </Button>
            </Form>

            <div className="gold-rule-thin my-4" />

            <div className="auth-notes">
              {NOTICES.map((notice) => (
                <div className="auth-note" key={notice.text}>
                  <i className={`bi ${notice.icon}`} aria-hidden="true" />
                  <span>{notice.text}</span>
                </div>
              ))}
            </div>

            <div className="text-center mt-4">
              <Link href="/" className="text-decoration-none small text-muted">
                <i className="bi bi-arrow-left me-1" aria-hidden="true" />
                Back to Home
              </Link>
            </div>
          </div>
        </div>

        <p className="text-center small text-muted mt-4 mb-0">
          Students looking for grievance services should use the{' '}
          <Link href="/igrs" className="fw-semibold text-decoration-none" style={{ color: 'var(--gold-700)' }}>
            IGRS Portal
          </Link>
          {' '}or the{' '}
          <Link
            href="/student/urise-portal"
            className="fw-semibold text-decoration-none"
            style={{ color: 'var(--gold-700)' }}
          >
            URISE Portal
          </Link>
          .
        </p>
      </Container>
    </div>
  );
}
