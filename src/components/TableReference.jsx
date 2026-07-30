export default function TableReference({ table }) {
  const previewRows = table.sample_rows.slice(0, 8);
  const columns = previewRows.length > 0 ? Object.keys(previewRows[0]) : [];

  return (
    <div className="rounded-lg border border-base-700 bg-base-900 p-4">
      <div className="text-xs font-mono text-accent">{table.name}</div>
      <p className="text-sm text-slate-400 mt-1.5 leading-relaxed">{table.description}</p>

      <div className="mt-4">
        <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">Fields</div>
        <div className="grid sm:grid-cols-2 gap-x-4 gap-y-1.5">
          {table.fields.map((f) => (
            <div key={f.name} className="text-xs">
              <span className="font-mono text-slate-200">{f.name}</span>
              <span className="text-slate-600"> ({f.type})</span>
              <span className="text-slate-500"> — {f.description}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-4">
        <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
          Sample Data ({table.sample_rows.length} rows total, showing {previewRows.length})
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs font-mono">
            <thead>
              <tr>
                {columns.map((col) => (
                  <th key={col} className="text-left px-2 py-1 text-slate-500 font-medium border-b border-base-700 whitespace-nowrap">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {previewRows.map((row, i) => (
                <tr key={i} className="border-b border-base-800">
                  {columns.map((col) => (
                    <td key={col} className="px-2 py-1 text-slate-300 whitespace-nowrap max-w-[240px] truncate">
                      {String(row[col] ?? '')}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
