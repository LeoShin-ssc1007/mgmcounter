import { useEffect, useState } from 'react';
import { Delete, Lock, X } from 'lucide-react';
import { verifyAdminPin } from '../utils/posLogic';

interface AdminPinModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const KEYPAD_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'clear', '0', 'back'] as const;

export function AdminPinModal({ open, onClose, onSuccess }: AdminPinModalProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) {
      setPin('');
      setError('');
    }
  }, [open]);

  const submitPin = (candidate: string) => {
    if (verifyAdminPin(candidate)) {
      setError('');
      setPin('');
      onSuccess();
    } else {
      setError('비밀번호가 올바르지 않습니다. 다시 입력해 주세요.');
      setPin('');
    }
  };

  const handleDigit = (digit: string) => {
    setError('');
    setPin((prev) => {
      if (prev.length >= 4) return prev;
      const next = prev + digit;
      if (next.length === 4) {
        window.setTimeout(() => submitPin(next), 80);
      }
      return next;
    });
  };

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (/^[0-9]$/.test(e.key)) {
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        setError('');
        setPin((prev) => prev.slice(0, -1));
      } else if (e.key === 'Enter' && pin.length > 0) {
        submitPin(pin);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-pin-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#071942]/55 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm bg-white rounded-2xl border border-[#DCE5F5] p-6 sm:p-7 animate-subtle-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#EFF4FF] text-[#0B3AA4] flex items-center justify-center">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h2 id="admin-pin-title" className="text-lg font-bold text-[#0F1D3A]">
                관리자 비밀번호
              </h2>
              <p className="text-xs text-[#5B6D91]">4자리 비밀번호를 입력해 주세요</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="p-2 -mr-2 -mt-1 text-[#66789C] hover:text-[#0B3AA4] rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div
          aria-label={`입력된 비밀번호 ${pin.length}자리`}
          className="flex items-center justify-center gap-4 py-4 mb-2 rounded-xl bg-[#F4F7FC] border border-[#DCE5F5]"
        >
          {[0, 1, 2, 3].map((idx) => (
            <span
              key={idx}
              className={`w-4 h-4 rounded-full transition-transform duration-150 ${
                idx < pin.length
                  ? 'bg-[#0B3AA4] scale-110'
                  : 'bg-[#D3DFF2]'
              }`}
            />
          ))}
        </div>

        <div className="min-h-6 flex items-center justify-center mb-4">
          {error ? (
            <p role="alert" className="text-xs font-semibold text-[#C62828]">
              {error}
            </p>
          ) : (
            <p className="text-xs text-[#6B7DA0]">키보드 숫자 입력도 지원됩니다</p>
          )}
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          {KEYPAD_KEYS.map((key) => {
            if (key === 'clear') {
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setPin('');
                    setError('');
                  }}
                  className="h-14 rounded-xl bg-[#F4F7FC] hover:bg-[#E7EFFC] text-[#33486E] text-sm font-semibold transition-colors"
                >
                  초기화
                </button>
              );
            }
            if (key === 'back') {
              return (
                <button
                  key={key}
                  type="button"
                  aria-label="한 글자 지우기"
                  onClick={() => {
                    setPin((prev) => prev.slice(0, -1));
                    setError('');
                  }}
                  className="h-14 rounded-xl bg-[#F4F7FC] hover:bg-[#E7EFFC] text-[#33486E] flex items-center justify-center transition-colors"
                >
                  <Delete className="w-5 h-5" />
                </button>
              );
            }
            return (
              <button
                key={key}
                type="button"
                onClick={() => handleDigit(key)}
                className="h-14 rounded-xl bg-white border border-[#DCE5F5] hover:bg-[#EFF4FF] hover:border-[#0B3AA4]/40 active:bg-[#0B3AA4] active:text-white text-[#0F1D3A] font-mono text-xl font-bold tabular-nums transition-colors"
              >
                {key}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => submitPin(pin)}
          disabled={pin.length < 4}
          className="w-full mt-4 h-12 rounded-xl bg-[#0B3AA4] hover:bg-[#092D80] disabled:bg-[#BFD0EE] disabled:cursor-not-allowed text-white text-sm font-bold transition-colors"
        >
          확인
        </button>
      </div>
    </div>
  );
}
