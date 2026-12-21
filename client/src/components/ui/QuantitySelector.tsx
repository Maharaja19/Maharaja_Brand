import { cn } from '../../lib/utils';

interface QuantitySelectorProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  disabled?: boolean;
}

export function QuantitySelector({
  value,
  onChange,
  min = 1,
  max = 99,
  size = 'md',
  className = '',
  disabled = false,
}: QuantitySelectorProps) {
  const sizeStyles = {
    sm: 'w-8 h-8 text-sm',
    md: 'w-10 h-10 text-base',
    lg: 'w-12 h-12 text-lg',
  };

  const buttonStyles = 'flex items-center justify-center rounded-lg border-2 border-border-color bg-white text-text-main font-semibold transition-all duration-200 hover:border-primary hover:bg-primary/5 disabled:opacity-50 disabled:cursor-not-allowed';

  const increment = () => {
    if (value < max) onChange(value + 1);
  };

  const decrement = () => {
    if (value > min) onChange(value - 1);
  };

  return (
    <div className={`inline-flex items-center gap-2 ${className}`}>
      <button
        type="button"
        onClick={decrement}
        disabled={disabled || value <= min}
        className={`${buttonStyles} ${sizeStyles[size]} ${value <= min ? 'opacity-50 cursor-not-allowed' : ''}`}
        aria-label="Decrease quantity"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
        </svg>
      </button>

      <span className={cn('font-semibold tabular-nums min-w-[2.5rem] text-center', {
        'text-sm': size === 'sm',
        'text-base': size === 'md',
        'text-lg': size === 'lg',
      })}>
        {value}
      </span>

      <button
        type="button"
        onClick={increment}
        disabled={disabled || value >= max}
        className={`${buttonStyles} ${sizeStyles[size]} ${value >= max ? 'opacity-50 cursor-not-allowed' : ''}`}
        aria-label="Increase quantity"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
        </svg>
      </button>
    </div>
  );
}