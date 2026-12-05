import UrlField, { FieldError } from '../UrlField'
import { Arrow, CloseIcon, Eyebrow, PrimaryButton, SecondaryButton } from '../primitives'
import { indexLabel } from './shared'

const ERROR_ID = 'compare-url-error'

function TargetsCard({
  urls,
  maxUrls,
  minUrls,
  input,
  onInputChange,
  onInputBlur,
  onInputClear,
  validationMessage,
  onAdd,
  onRemove,
  onCompare,
  isLoading,
}) {
  const atMax = urls.length >= maxUrls
  const canCompare = urls.length >= minUrls && !isLoading

  return (
    <div className="border-[1.5px] border-ink bg-card">
      <div className="flex items-center justify-between border-b border-line px-5 py-4">
        <Eyebrow className="font-semibold text-ink">Targets</Eyebrow>
        <span className="font-mono text-xs text-muted">
          {urls.length} of {maxUrls}
        </span>
      </div>

      {urls.length === 0 ? (
        <p className="border-b border-line px-5 py-6 text-[15px] text-muted">
          No targets yet. Add {minUrls} to {maxUrls} public URLs to compare.
        </p>
      ) : (
        <ol>
          {urls.map((u, i) => (
            <li key={u} className="flex items-center gap-5 border-b border-line px-5 py-3">
              <span className="font-mono text-xs text-muted">{indexLabel(i)}</span>
              <span className="min-w-0 flex-1 break-all font-mono text-[15px] text-ink">{u}</span>
              <button
                type="button"
                onClick={() => onRemove(u)}
                disabled={isLoading}
                aria-label={`Remove ${u}`}
                className="p-1 text-muted hover:text-ink disabled:opacity-40"
              >
                <CloseIcon />
              </button>
            </li>
          ))}
        </ol>
      )}

      <form className="flex flex-col gap-3 p-5 sm:flex-row" onSubmit={onAdd} noValidate>
        <UrlField
          large={false}
          quiet
          placeholder={atMax ? `Maximum of ${maxUrls} reached` : 'https://…'}
          aria-label="URL to add"
          aria-describedby={validationMessage ? ERROR_ID : undefined}
          value={input}
          onChange={onInputChange}
          onBlur={onInputBlur}
          onClear={onInputClear}
          disabled={isLoading || atMax}
          invalid={Boolean(validationMessage)}
        />
        <div className="flex gap-3">
          <SecondaryButton type="submit" disabled={isLoading || atMax} className="h-12 flex-1 sm:flex-none">
            <span aria-hidden="true" className="text-lg leading-none">+</span> Add
          </SecondaryButton>
          <PrimaryButton onClick={onCompare} disabled={!canCompare} className="h-12 flex-1 sm:flex-none">
            {isLoading ? (
              'Comparing…'
            ) : urls.length >= minUrls ? (
              <>
                Compare {urls.length} URLs <Arrow />
              </>
            ) : (
              'Compare'
            )}
          </PrimaryButton>
        </div>
      </form>

      {(validationMessage || (urls.length > 0 && urls.length < minUrls)) && (
        <div className="-mt-2 px-5 pb-4">
          {validationMessage ? (
            <FieldError id={ERROR_ID}>{validationMessage}</FieldError>
          ) : (
            <p className="text-sm text-muted">Add at least {minUrls} URLs to compare.</p>
          )}
        </div>
      )}
    </div>
  )
}

export default TargetsCard
