interface QuantityStepperProps {
  value: number;
  /** null 代表沒有上限 */
  max: number | null;
  onChange: (value: number) => void;
  /** 數量為 1 時按「−」的行為，例如從購物車移除 */
  onBelowMin?: () => void;
  disabled?: boolean;
}

export default function QuantityStepper({
  value,
  max,
  onChange,
  onBelowMin,
  disabled,
}: QuantityStepperProps) {
  const atMax = max !== null && value >= max;
  const buttonClass =
    "flex h-8 w-8 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-700 disabled:text-gray-300";

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        aria-label="減少數量"
        className={buttonClass}
        disabled={disabled || (value <= 1 && !onBelowMin)}
        onClick={() => (value <= 1 ? onBelowMin?.() : onChange(value - 1))}
      >
        −
      </button>
      <span className="w-6 text-center text-sm font-medium">{value}</span>
      <button
        type="button"
        aria-label="增加數量"
        className={buttonClass}
        disabled={disabled || atMax}
        onClick={() => onChange(value + 1)}
      >
        +
      </button>
    </div>
  );
}
