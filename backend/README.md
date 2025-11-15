Smart Recipe Generator - Backend

Run:
1. cd backend
2. npm install
3. npm start

APIs:
- GET /api/recipes
- GET /api/recipes/:id
- GET /api/ingredients
- POST /api/search  { ingredients: [], diet, difficulty, maxTime }
- POST /api/rate    { recipeId, rating }
- POST /api/favorite { recipeId }
- GET /api/suggestions
- POST /api/feedback { text }
