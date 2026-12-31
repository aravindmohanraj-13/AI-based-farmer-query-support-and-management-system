import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { LogOut, X, AlertTriangle } from 'lucide-react';
import { useI18n } from '../contexts/I18nContext';

/**
 * Accessible, translatable Logout Confirmation Modal.
 * Works identically on mobile, tablet, laptop, and desktop.
 */
export default function LogoutConfirmModal({
  isOpen,
  onCancel,
  onConfirm,
  isLoggingOut = false,
  errorMessage = ''
}) {
  const { t } = useI18n();
  const cancelBtnRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    cancelBtnRef.current?.focus();

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !isLoggingOut) {
        onCancel?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isLoggingOut, onCancel]);

  if (!isOpen) return null;

  const modalContent = (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[#1B4332]/40 backdrop-blur-sm animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="logout-modal-title"
      aria-describedby="logout-modal-desc"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isLoggingOut) onCancel?.();
      }}
    >
      <div className="w-full max-w-md bg-white rounded-3xl border border-[#E5E7EB] shadow-2xl p-5 sm:p-6 flex flex-col gap-4 font-sans">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#FFEBEE] border border-[#FFCDD2] flex items-center justify-center shrink-0">
              <LogOut className="w-5 h-5 text-[#D32F2F]" aria-hidden="true" />
            </div>
            <div>
              <h2 id="logout-modal-title" className="text-lg font-extrabold text-[#1B4332] leading-snug">
                {t('logout.confirmTitle', 'Confirm Logout')}
              </h2>
              <p id="logout-modal-desc" className="text-xs sm:text-sm text-[#5F6F52] mt-0.5">
                {t('logout.confirmMessage', 'Are you sure you want to log out?')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCancel}
            disabled={isLoggingOut}
            aria-label={t('common.close', 'Close')}
            className="p-2 rounded-xl text-[#5F6F52] hover:bg-slate-100 hover:text-[#1B4332] transition cursor-pointer disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-[#5F6F52] bg-[#F8FFF5] border border-[#C8E6C9]/60 rounded-xl p-3 leading-relaxed">
          {t('logout.dataSafeNote', 'Your account, advisory history, and saved farm records remain safe.')}
        </p>

        {errorMessage && (
          <div
            role="alert"
            className="flex items-start gap-2 p-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-medium"
          >
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-2">
          <button
            ref={cancelBtnRef}
            type="button"
            onClick={onCancel}
            disabled={isLoggingOut}
            className="min-h-[44px] px-5 rounded-xl border border-[#E5E7EB] bg-white hover:bg-slate-50 text-[#1B4332] font-bold text-xs sm:text-sm transition cursor-pointer disabled:opacity-50"
          >
            {t('logout.cancelBtn', 'Cancel')}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isLoggingOut}
            className="min-h-[44px] px-5 rounded-xl bg-[#D32F2F] hover:bg-[#C62828] text-white font-bold text-xs sm:text-sm shadow-sm transition cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {isLoggingOut ? (
              <span className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" aria-hidden="true" />
            ) : (
              <LogOut className="w-4 h-4" aria-hidden="true" />
            )}
            <span>{isLoggingOut ? t('logout.loggingOut', 'Logging out...') : t('logout.logoutBtn', 'Logout')}</span>
          </button>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
}
