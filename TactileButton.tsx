/*
 * From Uiverse.io by barisdogansutcu - https://uiverse.io/barisdogansutcu/fuzzy-bullfrog-72
 * MIT License, Copyright (c) barisdogansutcu (Barış Doğan Sütçü)
 */
import type { ButtonHTMLAttributes, ReactNode } from 'react';

export type TactileButtonVariant = 'default' | 'primary' | 'active' | 'danger';

export interface TactileButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: TactileButtonVariant;
  children: ReactNode;
}

export function TactileButton({
  variant = 'default',
  className = '',
  children,
  type = 'button',
  ...props
}: TactileButtonProps) {
  const variantClass =
    variant === 'primary'
      ? 'uiverse-bullfrog-btn--primary'
      : variant === 'active'
        ? 'uiverse-bullfrog-btn--active'
        : variant === 'danger'
          ? 'uiverse-bullfrog-btn--danger'
          : '';

  return (
    <button
      type={type}
      className={`uiverse-bullfrog-btn ${variantClass} ${className}`.trim()}
      {...props}
    >
      {children}
    </button>
  );
}
