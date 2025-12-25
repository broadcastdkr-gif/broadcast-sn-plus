import React, { ButtonHTMLAttributes, forwardRef } from 'react'
import { cn } from '../../lib/utils'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'accent'
  size?: 'sm' | 'md' | 'lg'
  isLoading?: boolean
  leftIcon?: React.ReactNode
  rightIcon?: React.ReactNode
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'primary',
      size = 'md',
      isLoading = false,
      leftIcon,
      rightIcon,
      children,
      disabled,
      ...props
    },
    ref
  ) => {
    const baseStyles =
      'inline-flex items-center justify-center gap-2 font-medium rounded-xl transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none active:scale-[0.98]'

    const variants = {
      primary: {
        className: 'bg-gradient-to-r text-black font-semibold shadow-lg hover:shadow-xl transition-all',
        style: {
          background: 'linear-gradient(to right, var(--accent), var(--accent-hover))',
          boxShadow: '0 10px 15px -3px rgba(242, 183, 5, 0.3), 0 4px 6px -2px rgba(242, 183, 5, 0.2)',
        },
        hoverStyle: {
          boxShadow: '0 20px 25px -5px rgba(242, 183, 5, 0.4), 0 10px 10px -5px rgba(242, 183, 5, 0.2)',
        },
        focusRing: 'focus:ring-amber-500',
      },
      secondary: {
        className: 'bg-surface text-primary hover:bg-surface-hover transition-colors',
        focusRing: 'focus:ring-slate-500',
      },
      outline: {
        className: 'border-2 bg-transparent text-primary hover:bg-surface transition-colors',
        style: {
          borderColor: 'var(--border)',
        },
        hoverStyle: {
          backgroundColor: 'var(--surface-hover)',
          borderColor: 'var(--border-hover)',
        },
        focusRing: 'focus:ring-slate-500',
      },
      ghost: {
        className: 'bg-transparent text-primary hover:bg-surface transition-colors',
        focusRing: 'focus:ring-slate-500',
      },
      danger: {
        className: 'bg-gradient-to-r from-red-600 to-red-700 text-white font-semibold shadow-lg hover:shadow-xl transition-all',
        hoverStyle: {
          background: 'linear-gradient(to right, rgb(220, 38, 38), rgb(185, 28, 28))',
        },
        focusRing: 'focus:ring-red-500',
      },
      accent: {
        className: 'bg-gradient-to-r from-blue-500 to-blue-600 text-white font-semibold shadow-lg hover:shadow-xl transition-all',
        hoverStyle: {
          background: 'linear-gradient(to right, rgb(59, 130, 246), rgb(37, 99, 235))',
        },
        focusRing: 'focus:ring-blue-500',
      },
    }

    const sizes = {
      sm: 'px-3 py-1.5 text-sm',
      md: 'px-4 py-2 text-base',
      lg: 'px-6 py-3 text-lg',
    }

    return (
      <button
        ref={ref}
        className={cn(baseStyles, variants[variant], sizes[size], className)}
        disabled={disabled || isLoading}
        {...props}
      >
        {isLoading ? (
          <>
            <svg
              className="animate-spin h-4 w-4"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
            <span>Chargement...</span>
          </>
        ) : (
          <>
            {leftIcon && <span className="flex-shrink-0">{leftIcon}</span>}
            {children}
            {rightIcon && <span className="flex-shrink-0">{rightIcon}</span>}
          </>
        )}
      </button>
    )
  }
)

Button.displayName = 'Button'

export default Button

