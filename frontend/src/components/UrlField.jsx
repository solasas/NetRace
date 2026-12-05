import { CloseIcon } from './primitives'

// Bordered URL input with an optional method prefix and a clear button.
function UrlField({ value, onChange, onClear, invalid, disabled, prefix, large = true, quiet = false, inputRef, ...props }) {
  const border = invalid ? 'border-bad' : quiet ? 'border-line focus-within:border-ink' : 'border-ink'
  const surface = disabled ? 'bg-sunk' : 'bg-card'

  return (
    <div
      className={`flex min-w-0 flex-1 items-stretch ${quiet ? 'border' : 'border-[1.5px]'} ${border} ${surface} ${
        large ? 'h-14' : 'h-12'
      } focus-within:ring-2 ${invalid ? 'focus-within:ring-bad/20' : 'focus-within:ring-ink/15'}`}
    >
      {prefix && (
        <span className="flex items-center border-r border-line px-4 font-mono text-[13px] tracking-wider text-muted">
          {prefix}
        </span>
      )}
      <input
        ref={inputRef}
        type="url"
        inputMode="url"
        autoComplete="off"
        spellCheck={false}
        value={value}
        onChange={onChange}
        disabled={disabled}
        aria-invalid={invalid || undefined}
        className={`min-w-0 flex-1 bg-transparent px-4 font-mono text-ink outline-none placeholder:text-faint disabled:text-ink-soft ${
          large ? 'text-[17px]' : 'text-[15px]'
        }`}
        {...props}
      />
      {value && onClear && !disabled && (
        <button
          type="button"
          onClick={onClear}
          aria-label="Clear URL"
          className="flex items-center px-4 text-muted hover:text-ink"
        >
          <CloseIcon size={15} />
        </button>
      )}
    </div>
  )
}

export function FieldError({ id, children }) {
  return (
    <p id={id} className="flex items-center gap-2 text-[15px] text-bad" role="alert">
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.4" />
        <path d="M8 4.5v4.5M8 10.8v.9" stroke="currentColor" strokeWidth="1.6" />
      </svg>
      {children}
    </p>
  )
}

export default UrlField
