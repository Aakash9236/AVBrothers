'use client';

import { forwardRef, useId } from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, id, className = '', ...props }, ref) => {
    const autoId = useId();
    const inputId = id || autoId;

    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={inputId}
            className="mb-1.5 block text-xs font-medium uppercase tracking-[0.1em] text-ink-secondary"
          >
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={inputId}
          aria-invalid={!!error}
          className={`min-h-[44px] w-full rounded-[2px] border bg-white px-3.5 py-2.5 text-sm text-ink-primary placeholder:text-ink-muted focus:outline-none focus:ring-1 ${
            error
              ? 'border-red-700 focus:border-red-700 focus:ring-red-700'
              : 'border-line-default focus:border-brand-900 focus:ring-brand-900'
          } ${className}`}
          {...props}
        />
        {error && <p className="mt-1 text-xs text-red-700">{error}</p>}
      </div>
    );
  },
);
Input.displayName = 'Input';
