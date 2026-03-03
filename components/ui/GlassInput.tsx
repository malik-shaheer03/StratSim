"use client";

import { type InputHTMLAttributes, useCallback, useRef } from "react";

interface GlassInputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  helperText?: string;
}

export default function GlassInput({
  label,
  helperText,
  id,
  className = "",
  type,
  min,
  max,
  step,
  value,
  onChange,
  ...props
}: GlassInputProps) {
  const inputId = id ?? label.toLowerCase().replace(/\s+/g, "-");
  const inputRef = useRef<HTMLInputElement>(null);
  const isNumber = type === "number";

  const clampAndFire = useCallback(
    (newValue: number) => {
      const s = step ? Number(step) : 1;
      let v = Math.round(newValue / s) * s;
      v = Number(v.toFixed(10));
      if (min !== undefined) v = Math.max(Number(min), v);
      if (max !== undefined) v = Math.min(Number(max), v);
      if (!inputRef.current || !onChange) return;
      // Directly set the value and call onChange with a synthetic-like event
      inputRef.current.value = String(v);
      const syntheticEvent = {
        target: inputRef.current,
        currentTarget: inputRef.current,
      } as React.ChangeEvent<HTMLInputElement>;
      onChange(syntheticEvent);
    },
    [min, max, step, onChange]
  );

  const increment = useCallback(() => {
    const current = Number(inputRef.current?.value ?? value ?? 0);
    const s = step ? Number(step) : 1;
    clampAndFire(current + s);
  }, [value, step, clampAndFire]);

  const decrement = useCallback(() => {
    const current = Number(inputRef.current?.value ?? value ?? 0);
    const s = step ? Number(step) : 1;
    clampAndFire(current - s);
  }, [value, step, clampAndFire]);

  const handleWheel = useCallback(
    (e: React.WheelEvent<HTMLInputElement>) => {
      if (!isNumber) return;
      e.preventDefault();
      const s = step ? Number(step) : 1;
      const current = Number(inputRef.current?.value ?? value ?? 0);
      clampAndFire(current + (e.deltaY < 0 ? s : -s));
    },
    [isNumber, step, value, clampAndFire]
  );

  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label
        htmlFor={inputId}
        className="text-xs font-medium text-white/50 tracking-wide"
      >
        {label}
      </label>

      <div className="glass-input-wrapper group relative">
        <input
          ref={inputRef}
          id={inputId}
          type={type}
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={onChange}
          onWheel={handleWheel}
          className={`glass-input input-glow w-full rounded-xl border border-white/[0.07] bg-white/[0.03] px-4 py-2.5 text-sm text-white/90 placeholder-white/25 backdrop-blur-xl transition-all duration-300 focus:border-cyan-500/35 focus:bg-white/[0.05] focus:outline-none ${
            isNumber ? "pr-9" : ""
          }`}
          {...props}
        />

        {isNumber && (
          <div className="absolute right-2 top-1/2 -translate-y-1/2 flex flex-col gap-0.5 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100">
            <button
              type="button"
              tabIndex={-1}
              onClick={increment}
              aria-label={`Increase ${label}`}
              className="flex h-4 w-4 items-center justify-center text-white/30 transition-all duration-150 hover:text-cyan-400 active:scale-75"
            >
              <svg className="h-2.5 w-2.5" viewBox="0 0 10 6" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <path d="M1 5l4-4 4 4" />
              </svg>
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={decrement}
              aria-label={`Decrease ${label}`}
              className="flex h-4 w-4 items-center justify-center text-white/30 transition-all duration-150 hover:text-cyan-400 active:scale-75"
            >
              <svg className="h-2.5 w-2.5" viewBox="0 0 10 6" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <path d="M1 1l4 4 4-4" />
              </svg>
            </button>
          </div>
        )}
      </div>

      {helperText && (
        <span className="text-[11px] text-white/30">{helperText}</span>
      )}
    </div>
  );
}
