import React from 'react';

export default function SuggestionList({ suggestions = [], onSelect = () => {}, favoriteIds = [], toggleFavorite = () => {} }) {
  if (!suggestions || suggestions.length === 0) {
    return <div style={{color:'#64748b'}}>No suggestions yet — try rating recipes to get personalized suggestions.</div>;
  }

  return (
    <div className="suggestions">
      <div className="suggestion-list" role="list" style={{maxHeight:260, overflowY:'auto', paddingRight:8}}>
        {suggestions.map(s => {
          const isFav = favoriteIds.includes(s.id);
          return (
            <div key={s.id} role="listitem" className={`suggestion-row ${isFav ? 'favorite' : ''}`} style={{display:'flex',alignItems:'center',justifyContent:'space-between', padding:'12px', borderRadius:8, border:'1px solid #f3eaea', marginBottom:8, background:'#fff'}}>
              <div style={{display:'flex',flexDirection:'column'}}>
                <div style={{display:'flex',gap:10, alignItems:'center'}}>
                  <div style={{fontWeight:700}}>{s.title}</div>
                  {isFav && <div className="fav-pill">★ Favorite</div>}
                </div>
                <div className="meta" style={{color:'#64748b', fontSize:13}}>{s.cuisine} • {s.difficulty} • {s.cook_time_min}m</div>
              </div>

              <div style={{display:'flex',flexDirection:'column',alignItems:'flex-end',minWidth:64}}>
                <div style={{fontWeight:800}}>{s.avgRating ? s.avgRating.toFixed(1) : '-'}</div>
                <div style={{fontSize:12,color:'#94a3b8'}}>{s.ratingCount || 0} ratings</div>
                <div style={{marginTop:8}}>
                  <button className="small" onClick={() => onSelect(s.id)}>View</button>
                  <button className="small" style={{marginLeft:8}} onClick={() => toggleFavorite(s.id)}>{isFav ? 'Unfav' : 'Fav'}</button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
