import React, { useMemo, useState } from 'react';

export default function IngredientSelector({ options = [], value = [], onChange = () => {} }) {
  const [filter, setFilter] = useState('');

  const filtered = useMemo(() => {
    const q = filter.trim().toLowerCase();
    return q ? options.filter(o => o.toLowerCase().includes(q)) : options;
  }, [options, filter]);

  function toggleOption(opt) {
    const exists = value.includes(opt);
    const next = exists ? value.filter(v => v !== opt) : [...value, opt];
    onChange(next);
  }

  function clear() {
    setFilter('');
    onChange([]);
  }

  return (
    <div>
      <div className="pantry-search">
        <input placeholder="Search pantry..." value={filter} onChange={e => setFilter(e.target.value)} />
        <button className="small" onClick={clear}>Clear</button>
      </div>

      <div className="pantry-list">
        {filtered.map(opt => {
          const checked = value.includes(opt);
          return (
            <label key={opt} className={`pantry-item ${checked ? 'checked' : ''}`} style={{cursor:'pointer'}}>
              <input type="checkbox" checked={checked} onChange={() => toggleOption(opt)} />
              <span style={{marginLeft:8}}>{opt[0].toUpperCase() + opt.slice(1)}</span>
            </label>
          );
        })}
      </div>
    </div>
  );
}
