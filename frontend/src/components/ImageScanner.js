import React, { useRef, useState } from 'react';

export default function ImageScanner({ onDetected = () => {}, knownIngredients = [] }) {
  const imgRef = useRef();
  const [loading, setLoading] = useState(false);

  // simplified scanner: fallback uses filename tokens
  async function handleFile(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setLoading(true);
    try {
      const nameWords = (file.name || '').replace(/\.[^.]+$/, '').split(/[_\-\s]+/).map(s => s.toLowerCase());
      // try to map to pantry known ingredients
      const pantryLower = (knownIngredients || []).map(p => p.toLowerCase());
      const matches = nameWords.filter(w => pantryLower.some(p => p.includes(w) || w.includes(p)));
      if (matches.length) {
        onDetected(matches, url);
      } else {
        // just send filename tokens if no pantry match
        onDetected(nameWords, url);
      }
    } catch (err) {
      console.error('scanner error', err);
    } finally {
      setLoading(false);
      // revoke URL after a bit
      setTimeout(() => URL.revokeObjectURL(url), 3000);
    }
  }

  return (
    <div className="scanner">
      <input type="file" accept="image/*" onChange={handleFile} />
      <div className="preview">
        <img alt="preview" ref={imgRef} style={{maxWidth:'100%', borderRadius:10}} />
      </div>
      {loading && <p>Detecting ingredients…</p>}
    </div>
  );
}
