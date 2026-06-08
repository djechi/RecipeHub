function normalizeName(name) {
  return String(name ?? "").trim().toLowerCase();
}

function significantWords(text) {
  return normalizeName(text)
    .split(/[\s,;/]+/)
    .map((w) => w.replace(/[^a-z0-9]/g, ""))
    .filter((w) => w.length > 2);
}

function ingredientMatches(pantryName, recipeName) {
  const p = normalizeName(pantryName);
  const r = normalizeName(recipeName);
  if (!p || !r) return false;
  if (r.includes(p) || p.includes(r)) return true;

  const pWords = significantWords(pantryName);
  const rWords = significantWords(recipeName);
  return pWords.some((pw) =>
    rWords.some((rw) => pw === rw || pw.includes(rw) || rw.includes(pw)),
  );
}

/** Extract ingredient name strings from DB JSON (array or { items } wrapper). */
function ingredientNamesFromPayload(raw) {
  let list = raw;
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    if (Array.isArray(raw.items)) {
      list = raw.items;
    } else {
      return [];
    }
  }
  if (!Array.isArray(list)) return [];

  return list
    .map((item) => {
      if (typeof item === "string") return normalizeName(item);
      if (item && typeof item === "object" && item.name) {
        return normalizeName(item.name);
      }
      return normalizeName(item);
    })
    .filter(Boolean);
}

/** Parse ?ingredients=a&ingredients=b (or legacy comma string). */
function parseIngredientQueryParam(query) {
  const raw = query?.ingredients;
  if (Array.isArray(raw)) {
    return raw.map((s) => normalizeName(s)).filter(Boolean);
  }
  if (typeof raw === "string" && raw.trim()) {
    return raw.split(",").map((s) => normalizeName(s)).filter(Boolean);
  }
  return [];
}

function recipeMatchesPantry(recipeNames, pantryNames) {
  if (!recipeNames.length || !pantryNames.length) return false;
  return recipeNames.every((ri) =>
    pantryNames.some((p) => ingredientMatches(p, ri)),
  );
}

function matchScore(recipeNames, pantryNames) {
  if (!recipeNames.length) return 0;
  const matched = recipeNames.filter((ri) =>
    pantryNames.some((p) => ingredientMatches(p, ri)),
  );
  return Math.round((matched.length / recipeNames.length) * 100);
}

module.exports = {
  ingredientMatches,
  ingredientNamesFromPayload,
  parseIngredientQueryParam,
  recipeMatchesPantry,
  matchScore,
};
