import React from 'react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info' | 'soft-primary' | 'soft-success' | 'soft-danger' | 'soft-info' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  icon?: React.ReactNode;
  isLoading?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  icon,
  isLoading = false,
  children,
  className = '',
  disabled,
  ...props
}) => {
  const getSizeClasses = () => {
    switch (size) {
      case 'sm':
        return 'h-8 px-2.5 text-xs';
      case 'lg':
        return 'h-11 px-5 text-sm font-semibold';
      case 'md':
      default:
        return 'h-9 px-3.5 text-[13px]';
    }
  };

  const getVariantClasses = () => {
    switch (variant) {
      case 'secondary':
        return 'bg-white text-[#495057] dark:bg-[#262a2f] dark:text-[#ced4da] border border-[#e9ebec] dark:border-[#2a2f34] hover:bg-[#f3f3f9] dark:hover:bg-[#31363c] active:bg-[#e9ebec]';
      case 'success':
        return 'bg-[#45cb85] text-white border border-[#45cb85] hover:bg-[#37a86f] active:bg-[#2f9561] shadow-xs';
      case 'danger':
        return 'bg-[#f06548] text-white border border-[#f06548] hover:bg-[#cc563d] active:bg-[#b84d37] shadow-xs';
      case 'warning':
        return 'bg-[#ffbe0b] text-white border border-[#ffbe0b] hover:bg-[#e0a800] active:bg-[#c99500] shadow-xs';
      case 'info':
        return 'bg-[#299cdb] text-white border border-[#299cdb] hover:bg-[#2385ba] active:bg-[#1e729f] shadow-xs';
      case 'soft-primary':
        return 'bg-[var(--color-primary-soft,rgba(78,181,41,0.1))] text-[var(--color-primary,#4eb529)] border border-transparent hover:bg-[var(--color-primary,#4eb529)] hover:text-white active:bg-[var(--color-primary-hover,#3d9221)]';
      case 'soft-success':
        return 'bg-[rgba(10,179,156,0.1)] text-[#0ab39c] border border-transparent hover:bg-[#0ab39c] hover:text-white active:bg-[#089680]';
      case 'soft-danger':
        return 'bg-[rgba(240,101,72,0.1)] text-[#f06548] border border-transparent hover:bg-[#f06548] hover:text-white active:bg-[#cc563d]';
      case 'soft-info':
        return 'bg-[rgba(41,156,219,0.1)] text-[#299cdb] border border-transparent hover:bg-[#299cdb] hover:text-white active:bg-[#2385ba]';
      case 'ghost':
        return 'bg-transparent text-[#495057] dark:text-[#ced4da] border border-transparent hover:bg-[#f3f3f9] dark:hover:bg-[#31363c] active:bg-[#e9ebec]';
      case 'primary':
      default:
        return 'bg-[var(--color-primary,#4eb529)] text-white border border-[var(--color-primary,#4eb529)] hover:bg-[var(--color-primary-hover,#3d9221)] active:bg-[var(--color-primary-hover,#3d9221)] shadow-xs';
    }
  };

  return (
    <button
      disabled={disabled || isLoading}
      className={`inline-flex items-center justify-center gap-1.5 rounded font-medium transition-all duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed select-none ${getSizeClasses()} ${getVariantClasses()} ${className}`}
      {...props}
    >
      {isLoading ? (
        <svg
          className="animate-spin -ml-1 mr-1.5 h-4 w-4 text-current"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
        >
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
          ></path>
        </svg>
      ) : (
        icon && <span className="shrink-0">{icon}</span>
      )}
      <span>{children}</span>
    </button>
  );
};

