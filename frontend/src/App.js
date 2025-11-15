import React, { useEffect, useState } from 'react';
import Header from './components/Header';
import ImageScanner from './components/ImageScanner';
import RecipeCard from './components/RecipeCard';
import IngredientSelector from './components/IngredientSelector';
import SuggestionList from './components/SuggestionList';
import ProjectInfo from './components/ProjectInfo'; // <-- ADDED import

const API = process.env.REACT_APP_API_URL || 'http://localhost:5000';

export default function App() {
  const [matches, setMatches] = useState([]);
  const [ingredientsList, setIngredientsList] = useState([]);
  const [selected, setSelected] = useState([]);
  const [filters, setFilters] = useState({ diet: 'any', maxTime: 120, difficulty: 'any' });
  const [suggestions, setSuggestions] = useState([]);
  const [loadingIngredients, setLoadingIngredients] = useState(true);

  const [favorites, setFavorites] = useState([]);
  const [favoriteIds, setFavoriteIds] = useState([]);
  

  // load pantry, recipes, suggestions, favorites
  useEffect(() => {
    fetchPantry();
    fetchAllRecipes();
    fetchFavorites().then(fetchSuggestions).catch(() => fetchSuggestions());
  }, []);

  function normalizeId(x) { return (x == null) ? '' : String(x); }

  async function fetchPantry() {
    setLoadingIngredients(true);
    try {
      const res = await fetch(`${API}/api/ingredients`);
      const data = await res.json();
      setIngredientsList(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Pantry load error', err);
      setIngredientsList([]);
    } finally {
      setLoadingIngredients(false);
    }
  }

  async function fetchAllRecipes() {
    try {
      const res = await fetch(`${API}/api/recipes`);
      const data = await res.json();
      setMatches((data || []).map(a => ({ ...a, id: normalizeId(a.id) })));
    } catch (err) {
      console.error('Recipes load error', err);
      setMatches([]);
    }
  }

  async function fetchFavorites() {
    try {
      const res = await fetch(`${API}/api/favorites`);
      const data = await res.json();
      const norm = (data || []).map(d => ({ ...d, id: normalizeId(d.id) }));
      setFavorites(norm);
      setFavoriteIds(norm.map(d => normalizeId(d.id)));
      return norm;
    } catch (err) {
      console.error('Favorites load error', err);
      setFavorites([]);
      setFavoriteIds([]);
      return [];
    }
  }

  async function fetchSuggestions(favs = null) {
    try {
      const q = (filters.diet && filters.diet !== 'any') ? `?diet=${filters.diet}` : '';
      const res = await fetch(`${API}/api/suggestions${q}`);
      const data = await res.json();
      const normalized = (data || []).map(d => ({ ...d, id: normalizeId(d.id) }));

      // put favorites first
      const favIdsLocal = favs ? favs.map(f => normalizeId(f.id)) : favoriteIds;
      normalized.sort((a, b) => {
        const aFav = favIdsLocal.includes(a.id) ? 1 : 0;
        const bFav = favIdsLocal.includes(b.id) ? 1 : 0;
        if (aFav !== bFav) return bFav - aFav;
        const aR = (a.avgRating || 0), bR = (b.avgRating || 0);
        if (bR !== aR) return bR - aR;
        return (b.ratingCount || 0) - (a.ratingCount || 0);
      });

      setSuggestions(normalized);
    } catch (err) {
      console.error('Suggestions load error', err);
      setSuggestions([]);
    }
  }

  async function doSearch(ings) {
    const body = { ingredients: ings, diet: filters.diet, difficulty: filters.difficulty, maxTime: filters.maxTime };
    try {
      const res = await fetch(`${API}/api/search`, {
        method: 'POST',
        headers: {'Content-Type':'application/json'},
        body: JSON.stringify(body)
      });
      const data = await res.json();
      setMatches((data || []).map(d => ({ ...d, id: normalizeId(d.id) })));
    } catch (err) {
      console.error('Search error', err);
      setMatches([]);
    }
  }

  function onDetected(labelsFromImage) {
    const labels = (labelsFromImage || []).map(s => String(s).toLowerCase());
    const merged = Array.from(new Set([...selected, ...labels]));
    setSelected(merged);
    doSearch(merged);
  }

  function onManualSearch(value) {
    const list = value.split(',').map(s => s.trim()).filter(Boolean);
    setSelected(list);
    doSearch(list);
  }

  function onSelectorChange(list) {
    setSelected(list);
    doSearch(list);
  }

  async function onFilterChange(changes) {
    const next = {...filters, ...changes};
    setFilters(next);
    if (selected.length) doSearch(selected);
    const favs = await fetchFavorites();
    await fetchSuggestions(favs);
  }

  async function toggleFavorite(recipeId) {
    // optimistic toggle
    const id = normalizeId(recipeId);
    setFavoriteIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
    try {
      const res = await fetch(`${API}/api/favorite`, {
        method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ recipeId: id })
      });
      if (!res.ok) throw new Error('favorite toggle failed');
      // refresh favorites list
      await fetchFavorites();
      await fetchSuggestions();
    } catch (err) {
      console.error('toggleFav failed', err);
      await fetchFavorites();
    }
  }

  async function rateRecipe(recipeId, r) {
    try {
      const res = await fetch(`${API}/api/rate`, {
        method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ recipeId, rating: r })
      });
      if (!res.ok) throw new Error('rating failed');
      // refresh lists (so avgRating updates)
      await fetchAllRecipes();
      await fetchSuggestions();
      await fetchFavorites();
      alert('Thanks for rating!');
    } catch (err) {
      console.error('rating failed', err);
      alert('Failed to rate — try again.');
    }
  }

  return (
    <div>
      <Header />
      <main className="container">
        <section className="left">
          <h2>Scan ingredients (image) or enter manually</h2>
          <ImageScanner onDetected={onDetected} knownIngredients={ingredientsList} />

          <div className="manual">
            <h3>Or type ingredients (comma separated)</h3>
            <ManualInput onSearch={onManualSearch} />
          </div>

          <div style={{marginTop:14}}>
            <h3>Pick from pantry</h3>
            {loadingIngredients ? (
              <div style={{padding:8,color:'#64748b'}}>Loading pantry…</div>
            ) : ingredientsList.length === 0 ? (
              <div style={{padding:8,color:'#64748b'}}>No pantry items available.</div>
            ) : (
              <IngredientSelector options={ingredientsList} value={selected} onChange={onSelectorChange} />
            )}
          </div>

          <div className="controls-row" style={{marginTop:12}}>
        <label>Diet:
        <select value={filters.diet} onChange={e => onFilterChange({ diet: e.target.value })}>
            <option value="any">Any</option>
            <option value="vegetarian">Vegetarian</option>
            <option value="vegan">Vegan</option>
            <option value="gluten-free">Gluten-free</option>
            <option value="non-vegetarian">Non-vegetarian</option>
            <option value="pescatarian">Pescatarian</option>
            <option value="keto">Keto / Low-carb</option>
            <option value="halal">Halal</option>
            <option value="low-sodium">Low-sodium</option>
        </select>
        </label>

            <label>Difficulty:
              <select value={filters.difficulty} onChange={e => onFilterChange({difficulty: e.target.value})}>
                <option value="any">Any</option>
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </label>
            <label>Max time:
              <input type="number" value={filters.maxTime} onChange={e => onFilterChange({maxTime: Number(e.target.value) || 0})} />
            </label>
          </div>

          <div style={{marginTop:14, display:'flex', gap:8}}>
            <button className="small" onClick={async () => { await fetchSuggestions(await fetchFavorites()); }}>Refresh Suggestions</button>
          </div>

          <div className="suggestions" style={{marginTop:16}}>
            <h4>Suggested for you</h4>
            <SuggestionList suggestions={suggestions} onSelect={(id) => {
              // load recipe
              (async () => {
                try {
                  const res = await fetch(`${API}/api/recipes/${id}`);
                  if (!res.ok) throw new Error('load failed');
                  const r = await res.json();
                  setMatches([r]);
                } catch (err) {
                  console.error(err);
                }
              })();
            }} favoriteIds={favoriteIds} toggleFavorite={toggleFavorite} />
          </div>
        </section>

        <section className="right">
          <h2>Matched Recipes</h2>

          <div className="matches-frame panel" aria-label="Matched recipes panel">
            <div className="grid">
              {matches.length === 0 ? (
                <div className="empty-state">No matches yet — try scanning an image, selecting pantry items, or typing ingredients.</div>
              ) : matches.map(r => (
                <RecipeCard
                  key={r.id}
                  recipe={r}
                  apiUrl={API}
                  isFavorite={favoriteIds.includes(String(r.id))}
                  toggleFavorite={() => toggleFavorite(r.id)}
                  rateRecipe={(n) => rateRecipe(r.id, n)}
                />
              ))}
            </div>
          </div>

          <h2 style={{marginTop:18}}>Your Favorites</h2>
          <div className="favorites-frame panel" aria-label="Favorites panel">
            {favorites.length === 0 ? (
              <div className="empty-state">No favorites yet — click ❤ Favorite on recipe cards to add. Your favorites will appear here.</div>
            ) : (
              <div className="favorites-grid">
                {favorites.map(f => (
                  <RecipeCard
                    key={f.id}
                    recipe={f}
                    apiUrl={API}
                    isFavorite={true}
                    toggleFavorite={() => toggleFavorite(f.id)}
                    rateRecipe={(n) => rateRecipe(f.id, n)}
                  />
                ))}
              </div>
            )}
          </div>
        </section>
      </main>

      {/* Project info panel attached below the existing app UI */}
      <div style={{ maxWidth: 1100, margin: '28px auto', padding: '0 18px' }}>
        <ProjectInfo />
      </div>
    </div>
  );
}

function ManualInput({ onSearch }) {
  const [v, setV] = useState('');
  return (
    <div>
      <input placeholder="eg: tomato, pasta, garlic" value={v} onChange={e => setV(e.target.value)} />
      <div className="row" style={{marginTop:8}}>
        <button className="button-primary" onClick={() => { if (v) { onSearch(v); setV(''); } }}>Match</button>
      </div>
    </div>
  );
}
