// frontend/src/components/RecipeCard.js
import React, { useState } from "react";
import RecipeDetail from "./RecipeDetail";

export default function RecipeCard({
  recipe,
  isFavorite = false,
  toggleFavorite = () => {},
  rateRecipe = () => {},
}) {
  const [open, setOpen] = useState(false);
  const [servings, setServings] = useState(recipe.servings || 1);

  return (
    <>
      <article className="card">

        {/* ---------- TITLE ROW ---------- */}
        <div className="card-header" style={{ display: "flex", justifyContent: "space-between" }}>
          <h3 className="card-title">{recipe.title}</h3>
          <div className="meta">{recipe.cook_time_min}m</div>
        </div>

        {/* ---------- META INFO ---------- */}
        <div className="meta" style={{ marginBottom: 6 }}>
          {recipe.cuisine} • {recipe.difficulty}
        </div>

        {/* ---------- BADGES ---------- */}
        <div className="badges">
          <span className="badge">{recipe.calories} kcal</span>
          <span className="badge">{recipe.protein_g}g protein</span>

          {(recipe.diet || []).map((d) => (
            <span key={d} className="badge">
              {d}
            </span>
          ))}
        </div>

        {/* ---------- FIRST STEP PREVIEW ---------- */}
        <p className="card-lead">
          {(recipe.steps && recipe.steps[0]) || ""}
        </p>

        {/* ---------- ACTION BAR ---------- */}
        <div className="card-controls">

          {/* Servings */}
          <div className="servings">
            <input
              type="number"
              min="1"
              value={servings}
              onChange={(e) =>
                setServings(Math.max(1, Number(e.target.value) || 1))
              }
            />
            <span className="servings-label">Servings</span>
          </div>

          {/* View button */}
          <button className="btn-outline" onClick={() => setOpen(true)}>
            View
          </button>

          {/* Favorite heart */}
          <button
            className={`fav-btn ${isFavorite ? "active" : "ghost"}`}
            onClick={toggleFavorite}
          >
            {isFavorite ? "❤️" : "🤍"}
          </button>
        </div>

        {/* ---------- RATING ---------- */}
        <div className="rating-row">
          <span className="rate-label">Rate:</span>
          <div className="rate-buttons">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                className="btn-circle"
                onClick={() => rateRecipe(n)}
              >
                {n}
              </button>
            ))}
          </div>
        </div>
      </article>

      {/* ---------- MODAL ---------- */}
      {open && (
        <RecipeDetail
          recipe={recipe}
          servings={servings}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
