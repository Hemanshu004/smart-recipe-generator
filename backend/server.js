// backend/server.js
const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();

// Use FRONTEND_URL env var for CORS (set this on Render to your frontend origin)
// Fallback to localhost for local dev
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';

app.use(cors({ origin: FRONTEND_URL, credentials: true }));
app.use(express.json());

// Paths to data files (must exist in the same folder as server.js)
const RECIPES_FILE = path.join(__dirname, 'recipes.json');      // your recipes
const INGREDIENTS_FILE = path.join(__dirname, 'ingredients.json'); // pantry list

// Serve static files (images, etc.) from backend/public if you have any
app.use(express.static(path.join(__dirname, 'public')));

// Helper: read JSON file safely
function readJson(filePath, fallback = []) {
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(raw);
  } catch (err) {
    console.warn(`readJson: failed to read ${filePath}:`, err.message);
    return fallback;
  }
}

// Load recipes and ingredients into memory at startup (we'll refresh from disk on-demand)
let recipes = readJson(RECIPES_FILE, []);

// Ratings store: { recipeId: [1,5,3,...] }
const ratings = {}; // in-memory; not persisted across restarts

// Favorite IDs (in-memory)
let favIds = [];

// Utility: normalize id to string
function normalizeId(x) {
  if (x === undefined || x === null) return '';
  return String(x);
}

// Utility: compute avg rating + count for recipe
function computeRatingForRecipe(id) {
  const arr = ratings[normalizeId(id)] || [];
  const count = arr.length;
  const avg = count ? (arr.reduce((s, v) => s + v, 0) / count) : 0;
  return { avgRating: Math.round(avg * 10) / 10, ratingCount: count };
}

/* -------------------------
   API endpoints (unchanged)
   ------------------------- */

// Endpoint: GET /api/recipes
app.get('/api/recipes', (req, res) => {
  // attach rating info to each recipe copy
  const withRatings = (recipes || []).map(r => {
    const id = normalizeId(r.id);
    const { avgRating, ratingCount } = computeRatingForRecipe(id);
    return { ...r, id: id, avgRating, ratingCount };
  });
  res.json(withRatings);
});

// Endpoint: GET /api/recipes/:id
app.get('/api/recipes/:id', (req, res) => {
  const id = normalizeId(req.params.id);
  const r = (recipes || []).find(x => normalizeId(x.id) === id);
  if (!r) return res.status(404).json({ error: 'not found' });
  const { avgRating, ratingCount } = computeRatingForRecipe(id);
  res.json({ ...r, id, avgRating, ratingCount });
});

// Endpoint: POST /api/search
// body: { ingredients: [ 'tomato','onion' ], diet, difficulty, maxTime }
app.post('/api/search', (req, res) => {
  const { ingredients = [], diet, difficulty, maxTime } = req.body || {};
  const lower = (ingredients || []).map(x => String(x).toLowerCase());

  function recipeMatches(r) {
    // filter by diet (if provided and not 'any')
    if (diet && diet !== 'any') {
      const recipeDiet = (r.diet || []).map(d => String(d).toLowerCase());
      if (diet === 'non-vegetarian') {
        if (recipeDiet.includes('vegetarian') || recipeDiet.includes('vegan')) {
          return false;
        }
      } else {
        if (!recipeDiet.includes(String(diet).toLowerCase())) return false;
      }
    }

    // difficulty filter
    if (difficulty && difficulty !== 'any' && String(r.difficulty).toLowerCase() !== String(difficulty).toLowerCase()) {
      return false;
    }

    // max time
    if (typeof maxTime === 'number' && maxTime > 0) {
      if (typeof r.cook_time_min === 'number' && r.cook_time_min > maxTime) return false;
    }

    // If no ingredients provided — include recipe
    if (!lower.length) return true;

    // match: if any of the provided ingredient strings match any ingredient name or vice versa
    const ingNames = (r.ingredients || []).map(i => String(i.name).toLowerCase());
    return lower.some(l => ingNames.some(i => i.includes(l) || l.includes(i)));
  }

  const matched = (recipes || []).filter(recipeMatches).map(r => {
    const id = normalizeId(r.id);
    const { avgRating, ratingCount } = computeRatingForRecipe(id);
    return { ...r, id, avgRating, ratingCount };
  });

  res.json(matched);
});

// Endpoint: GET /api/ingredients
app.get('/api/ingredients', (req, res) => {
  const ings = readJson(INGREDIENTS_FILE, []);
  if (!Array.isArray(ings)) return res.status(500).json([]);
  res.json(ings);
});

// Endpoint: GET /api/suggestions
app.get('/api/suggestions', (req, res) => {
  const qDiet = req.query.diet;
  let list = (recipes || []).map(r => {
    const id = normalizeId(r.id);
    const { avgRating, ratingCount } = computeRatingForRecipe(id);
    return { ...r, id, avgRating, ratingCount };
  });

  if (qDiet && qDiet !== 'any') {
    const dietLower = String(qDiet).toLowerCase();
    list = list.filter(r => (r.diet || []).map(d => String(d).toLowerCase()).includes(dietLower));
  }

  list.sort((a, b) => {
    const aFav = favIds.includes(a.id) ? 1 : 0;
    const bFav = favIds.includes(b.id) ? 1 : 0;
    if (aFav !== bFav) return bFav - aFav;
    const aR = a.avgRating || 0, bR = b.avgRating || 0;
    if (bR !== aR) return bR - aR;
    return (b.ratingCount || 0) - (a.ratingCount || 0);
  });

  res.json(list);
});

// Endpoint: POST /api/favorite (toggle)
app.post('/api/favorite', (req, res) => {
  const { recipeId } = req.body || {};
  if (!recipeId) return res.status(400).json({ error: 'Missing recipeId' });
  const id = normalizeId(recipeId);
  if (favIds.includes(id)) {
    favIds = favIds.filter(x => x !== id);
  } else {
    favIds.push(id);
  }
  res.json({ success: true, favIds });
});

// Endpoint: GET /api/favorites
app.get('/api/favorites', (req, res) => {
  const favorites = favIds.map(id => (recipes || []).find(r => normalizeId(r.id) === id)).filter(Boolean)
    .map(r => {
      const id = normalizeId(r.id);
      const { avgRating, ratingCount } = computeRatingForRecipe(id);
      return { ...r, id, avgRating, ratingCount };
    });
  res.json(favorites);
});

// Endpoint: POST /api/rate
app.post('/api/rate', (req, res) => {
  const { recipeId, rating } = req.body || {};
  if (!recipeId || !rating) return res.status(400).json({ error: 'Missing recipeId or rating' });
  const r = Number(rating);
  if (!Number.isFinite(r) || r < 1 || r > 5) return res.status(400).json({ error: 'rating must be 1-5' });

  const id = normalizeId(recipeId);
  if (!ratings[id]) ratings[id] = [];
  ratings[id].push(r);

  const { avgRating, ratingCount } = computeRatingForRecipe(id);
  res.json({ success: true, avgRating, ratingCount });
});

// Optional: reload data from disk (debug route)
app.post('/api/reload', (req, res) => {
  recipes = readJson(RECIPES_FILE, []);
  res.json({ success: true, count: (recipes || []).length });
});

/* -------------------------
   Health & misc endpoints
   ------------------------- */

// Health-check (recommended for Render)
app.get('/health', (req, res) => {
  res.json({ ok: true, env: process.env.NODE_ENV || 'development' });
});

/* -------------------------
   Start server (Render-ready)
   ------------------------- */
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT} — FRONTEND_URL=${FRONTEND_URL}`);
});
