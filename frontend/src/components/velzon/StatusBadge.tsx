import React from 'react';

export type BadgeVariant = 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info' | 'dark' | 'light';

interface StatusBadgeProps {
  variant?: BadgeVariant;
  children: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  variant = 'primary',
  children,
  icon,
  className = '',
}) => {
  const getVariantClasses = () => {
    switch (variant) {
      case 'success':
        return 'bg-[rgba(69,203,133,0.12)] text-[#37a86f] dark:text-[#45cb85] border border-[rgba(69,203,133,0.25)]';
      case 'danger':
        return 'bg-[rgba(240,101,72,0.12)] text-[#f06548] border border-[rgba(240,101,72,0.25)]';
      case 'warning':
        return 'bg-[rgba(255,190,11,0.12)] text-[#d68a18] dark:text-[#ffbe0b] border border-[rgba(255,190,11,0.25)]';
      case 'info':
        return 'bg-[rgba(41,156,219,0.12)] text-[#299cdb] border border-[rgba(41,156,219,0.25)]';
      case 'secondary':
        return 'bg-[rgba(53,119,241,0.12)] text-[#3577f1] border border-[rgba(53,119,241,0.25)]';
      case 'dark':
        return 'bg-[rgba(33,37,41,0.12)] text-[#212529] dark:text-[#ced4da] border border-[rgba(33,37,41,0.25)]';
      case 'light':
        return 'bg-[#f3f3f9] text-[#495057] dark:bg-[#31363c] dark:text-[#ced4da] border border-[#e9ebec] dark:border-[#2a2f34]';
      case 'primary':
      default:
        return 'bg-[var(--color-primary-soft,rgba(78,181,41,0.12))] text-[var(--color-primary,#4eb529)] border border-[var(--color-primary-soft,rgba(78,181,41,0.25))]';
    }
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-medium leading-normal tracking-wide transition-colors ${getVariantClasses()} ${className}`}
    >
      {icon && <span className="shrink-0">{icon}</span>}
      <span>{children}</span>
    </span>
  );
};

