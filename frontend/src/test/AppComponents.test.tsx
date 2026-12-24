import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { LoginPage } from '../pages/LoginPage';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';

describe('UI Components', () => {
  it('renders ConfirmDialog with honest warning text', () => {
    render(
      <ConfirmDialog
        open={true}
        title="Confirm Cleanup"
        description="Delete temporary server file?"
        warning="Physical sanitization is NOT verified."
        onConfirm={() => {}}
        onCancel={() => {}}
      />
    );
    expect(screen.getByText('Confirm Cleanup')).toBeInTheDocument();
    expect(screen.getByText(/Physical sanitization is NOT verified/i)).toBeInTheDocument();
  });

  it('renders LoginPage with zero-knowledge notice', () => {
    render(
      <BrowserRouter>
        <ToastProvider>
          <AuthProvider>
            <LoginPage />
          </AuthProvider>
        </ToastProvider>
      </BrowserRouter>
    );
    expect(screen.getByText('SecureFileWiper')).toBeInTheDocument();
    expect(screen.getByLabelText(/Email or Username/i)).toBeInTheDocument();
    expect(screen.getByText(/Zero-Knowledge Design/i)).toBeInTheDocument();
  });
});
