export default function ResultsPanel({ result }) {
  if (!result) {
    return (
      <div className="h-40 flex items-center justify-center text-xs text-slate-600 border-t border-base-700">
        Run a query to see matching log results here.
      </div>
    );
  }

  const { rows, summary } = result;
  const columns = rows.length > 0 ? Object.keys(rows[0]) : [];

  return (
    <div className="border-t border-base-700 flex flex-col max-h-56">
      <div className="px-3 py-1.5 text-xs text-slate-500 border-b border-base-700">{summary}</div>
      <div className="overflow-auto scrollbar-thin flex-1">
        {rows.length === 0 ? (
          <div className="p-3 text-xs text-slate-600 italic">
            No matching rows. Double-check field names and values against the log source, or widen
            your filter.
          </div>
        ) : (
          <table className="w-full text-xs font-mono">
            <thead className="sticky top-0 bg-base-900">
              <tr>
                {columns.map((col) => (
                  <th key={col} className="text-left px-2 py-1 text-slate-500 font-medium border-b border-base-700 whitespace-nowrap">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <tr key={i} className="border-b border-base-800 hover:bg-base-800/50">
                  {columns.map((col) => (
                    <td key={col} className="px-2 py-1 text-slate-300 whitespace-nowrap">
                      {String(row[col] ?? '')}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
