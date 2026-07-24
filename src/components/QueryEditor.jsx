const LANGUAGE_LABELS = {
  kql: 'KQL',
  spl: 'SPL',
  solarwinds: 'SolarWinds',
};

export default function QueryEditor({
  languages,
  activeLanguage,
  onLanguageChange,
  value,
  onChange,
  onRun,
  onHint,
  onSubmit,
  hintsAvailable,
  showSubmit = true,
  submitLabel = 'Submit Findings',
}) {
  return (
    <div className="border-t border-base-700 bg-base-900">
      <div className="flex items-center justify-between px-3 pt-2">
        <div className="flex gap-1">
          {languages.map((lang) => (
            <button
              key={lang}
              onClick={() => onLanguageChange(lang)}
              disabled={lang !== activeLanguage && !languages.includes(lang)}
              className={`px-3 py-1 text-xs font-medium rounded-t-md border-b-2 transition-colors ${
                activeLanguage === lang
                  ? 'border-accent text-accent bg-base-800'
                  : 'border-transparent text-slate-500 hover:text-slate-300'
              }`}
            >
              {LANGUAGE_LABELS[lang] || lang}
            </button>
          ))}
        </div>
      </div>
      <div className="p-3">
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={`Write your ${LANGUAGE_LABELS[activeLanguage]} query here...`}
          spellCheck={false}
          className="w-full h-28 bg-base-950 border border-base-600 rounded-md p-3 font-mono text-sm text-slate-200 focus:outline-none focus:ring-1 focus:ring-accent resize-none"
        />
        <div className="flex items-center gap-2 mt-2">
          <button
            onClick={onRun}
            className="px-3 py-1.5 text-xs font-medium rounded-md bg-accent text-base-950 hover:bg-accent/90 transition-colors"
          >
            Run Query
          </button>
          <button
            onClick={onHint}
            disabled={!hintsAvailable}
            className="px-3 py-1.5 text-xs font-medium rounded-md border border-base-600 text-slate-300 hover:bg-base-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            Get Hint
          </button>
          {showSubmit && (
            <button
              onClick={onSubmit}
              className="ml-auto px-3 py-1.5 text-xs font-medium rounded-md bg-signal-resolved/90 text-base-950 hover:bg-signal-resolved transition-colors"
            >
              {submitLabel}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
