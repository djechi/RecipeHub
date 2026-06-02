const MODELS = ["gemini-2.5-flash", "gemini-2.0-flash-lite", "gemini-2.0-flash"];
const API_BASE = "https://generativelanguage.googleapis.com/v1beta";

function getApiKey() {
  return process.env.GEMINI_API_KEY?.trim() || "";
}

function parseJsonFromText(text) {
  const trimmed = String(text).trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
  const raw = fenced ? fenced[1].trim() : trimmed;
  return JSON.parse(raw);
}

function toNumber(v) {
  const n = typeof v === "number" ? v : parseFloat(String(v ?? ""));
  return Number.isFinite(n) ? Math.round(n * 10) / 10 : 0;
}

async function callGemini(prompt) {
  const apiKey = getApiKey();
  if (!apiKey) {
    return { error: "GEMINI_API_KEY not configured" };
  }

  const body = {
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: {
      responseMimeType: "application/json",
      temperature: 0.2,
    },
  };

  const authAttempts = [
    (url) => ({ headers: { "Content-Type": "application/json" }, url: `${url}?key=${apiKey}` }),
    (url) => ({
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      url,
    }),
    (url) => ({
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      url,
    }),
  ];

  let lastError = null;

  for (const model of MODELS) {
    const baseUrl = `${API_BASE}/models/${model}:generateContent`;

    for (const buildAttempt of authAttempts) {
      const { headers, url } = buildAttempt(baseUrl);

      const res = await fetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify(body),
      });

      if (res.ok) {
        const data = await res.json();
        const text =
          data.candidates?.[0]?.content?.parts?.[0]?.text ??
          data.candidates?.[0]?.content?.parts?.map((p) => p.text).join("") ??
          "";

        if (!text) {
          return { error: "Empty response from Gemini" };
        }

        try {
          return { data: parseJsonFromText(text) };
        } catch {
          return { error: "Could not parse AI response as JSON" };
        }
      }

      lastError = await res.text();

      if (res.status === 401 || res.status === 403) {
        continue;
      }

      if (res.status === 404 || res.status === 429) {
        break;
      }

      throw new Error(`Gemini request failed (${model}): ${lastError}`);
    }
  }

  throw new Error(`Gemini request failed: ${lastError}`);
}

async function estimateNutrition(query) {
  try {
    const result = await callGemini(`You are a nutrition assistant. Estimate macros for this food ingredient line:
"${query}"

Return ONLY valid JSON:
{
  "name": "short ingredient name",
  "calories": number,
  "protein": number,
  "carbs": number,
  "fat": number,
  "price": number,
  "note": "brief note"
}

Rules:
- Values are for the FULL amount in the query (not per 100g unless query says 100g).
- price is estimated USD at a US grocery store.
- Round to one decimal.`);

    if (result.error) return { error: result.error };

    const parsed = result.data;
    return {
      estimate: {
        name: String(parsed.name ?? query).trim(),
        calories: toNumber(parsed.calories),
        protein: toNumber(parsed.protein),
        carbs: toNumber(parsed.carbs),
        fat: toNumber(parsed.fat),
        price: toNumber(parsed.price),
        note: parsed.note ? String(parsed.note) : undefined,
        source: "ai",
      },
    };
  } catch (err) {
    throw err;
  }
}

async function estimateAllIngredients(ingredientLines) {
  if (!ingredientLines.length) {
    return { error: "No ingredients provided" };
  }

  const list = ingredientLines
    .map((line, i) => `${i}: ${line}`)
    .join("\n");

  try {
    const result = await callGemini(`Estimate nutrition and grocery cost for each ingredient line (US prices):

${list}

Return ONLY valid JSON:
{
  "items": [
    {
      "index": 0,
      "name": "ingredient name",
      "calories": number,
      "protein": number,
      "carbs": number,
      "fat": number,
      "price": number
    }
  ],
  "note": "optional brief summary"
}

Rules:
- One object per input index, same order.
- Values for the FULL amount listed (e.g. "2 cups rice" means both cups).
- If no amount given, assume one typical serving.`);

    if (result.error) return { error: result.error };
    return { items: result.data.items ?? [], note: result.data.note };
  } catch (err) {
    throw err;
  }
}

async function analyzeRecipe({ title, ingredients, servingSize, category }) {
  const lines = ingredients
    .map((ing, i) => {
      const amount = ing.amount ? `${ing.amount} ` : "";
      const macros = ing.calories
        ? ` [known: ${ing.calories} cal, $${ing.price ?? "?"}]`
        : "";
      return `${i}: ${amount}${ing.name}${macros}`;
    })
    .join("\n");

  const servings = servingSize && servingSize > 0 ? servingSize : 1;

  try {
    const result = await callGemini(`Analyze this home recipe for a recipe sharing app.

Title: ${title || "Untitled"}
Category: ${category || "Dinner"}
Servings: ${servings}

Ingredients:
${lines || "(none)"}

Return ONLY valid JSON:
{
  "description": "2-3 appetizing sentences for social media",
  "summary": "one line cost/nutrition summary",
  "totalCost": number,
  "costPerServing": number,
  "totals": { "calories": number, "protein": number, "carbs": number, "fat": number },
  "perServing": { "calories": number, "protein": number, "carbs": number, "fat": number },
  "suggestedTags": ["tag1", "tag2"],
  "ingredients": [
    {
      "index": 0,
      "price": number,
      "calories": number,
      "protein": number,
      "carbs": number,
      "fat": number
    }
  ]
}

Rules:
- Fill in missing ingredient price/macros where not marked [known].
- totalCost = sum of ingredient prices + reasonable estimate for the full recipe.
- costPerServing = totalCost / ${servings}.
- totals = sum of all ingredient macros for the whole recipe.
- perServing = totals divided by ${servings}.
- suggestedTags from: High-Protein, Vegetarian, Vegan, Gluten-Free, Quick, Healthy, Comfort Food, Low-Carb, Budget-Friendly.
- Use realistic US grocery prices.`);

    if (result.error) return { error: result.error };

    const p = result.data;
    return {
      analysis: {
        description: String(p.description ?? "").trim(),
        summary: String(p.summary ?? "").trim(),
        totalCost: toNumber(p.totalCost),
        costPerServing: toNumber(p.costPerServing),
        totals: {
          calories: toNumber(p.totals?.calories),
          protein: toNumber(p.totals?.protein),
          carbs: toNumber(p.totals?.carbs),
          fat: toNumber(p.totals?.fat),
        },
        perServing: {
          calories: toNumber(p.perServing?.calories),
          protein: toNumber(p.perServing?.protein),
          carbs: toNumber(p.perServing?.carbs),
          fat: toNumber(p.perServing?.fat),
        },
        suggestedTags: Array.isArray(p.suggestedTags)
          ? p.suggestedTags.map(String).slice(0, 5)
          : [],
        ingredients: Array.isArray(p.ingredients) ? p.ingredients : [],
      },
    };
  } catch (err) {
    throw err;
  }
}

function isConfigured() {
  return Boolean(getApiKey());
}

async function suggestRecipeCopy({ title, ingredients, category }) {
  const lines = (ingredients ?? [])
    .filter((ing) => String(ing.name ?? "").trim())
    .map((ing) => {
      const amount = ing.amount ? `${ing.amount} ` : "";
      return `${amount}${ing.name}`.trim();
    });

  if (lines.length === 0 && !String(title ?? "").trim()) {
    return { error: "Add a title or at least one ingredient" };
  }

  try {
    const result = await callGemini(`You help people write recipe posts for a friendly cooking app.

Title: ${title || "Untitled"}
Category: ${category || "Dinner"}
Ingredients: ${lines.join(", ") || "not listed yet"}

Return ONLY valid JSON:
{
  "description": "2-3 warm, specific sentences about the dish (no hashtag spam)",
  "suggestedTags": ["tag1", "tag2"]
}

Rules:
- suggestedTags: pick 2-4 from: High-Protein, Vegetarian, Vegan, Gluten-Free, Quick, Healthy, Comfort Food, Low-Carb, Budget-Friendly
- Do NOT invent nutrition numbers or prices.`);

    if (result.error) return { error: result.error };

    const p = result.data;
    return {
      suggestion: {
        description: String(p.description ?? "").trim(),
        suggestedTags: Array.isArray(p.suggestedTags)
          ? p.suggestedTags.map(String).slice(0, 4)
          : [],
      },
    };
  } catch (err) {
    throw err;
  }
}

async function suggestMealIdeas(ingredientNames) {
  const names = ingredientNames.map((n) => String(n).trim()).filter(Boolean);
  if (names.length < 2) {
    return { error: "Add at least 2 ingredients" };
  }

  try {
    const result = await callGemini(`Someone has these ingredients at home:
${names.join(", ")}

Suggest 3 realistic dishes they could cook (home cooking, not restaurant fancy).

Return ONLY valid JSON:
{
  "ideas": [
    { "title": "short dish name", "blurb": "one sentence why it works with their pantry" }
  ]
}`);

    if (result.error) return { error: result.error };

    const ideas = Array.isArray(result.data.ideas) ? result.data.ideas : [];
    return {
      ideas: ideas.slice(0, 3).map((idea) => ({
        title: String(idea.title ?? "").trim(),
        blurb: String(idea.blurb ?? "").trim(),
      })),
    };
  } catch (err) {
    throw err;
  }
}

async function getCookingTips({ title, ingredients, steps }) {
  const lines = (ingredients ?? [])
    .filter((ing) => String(ing.name ?? "").trim())
    .map((ing) => {
      const amount = ing.amount ? `${ing.amount} ` : "";
      return `${amount}${ing.name}`.trim();
    });

  const stepText = (steps ?? []).filter((s) => String(s).trim()).join("\n");

  try {
    const result = await callGemini(`Give brief, practical help for this home recipe.

Title: ${title || "Recipe"}
Ingredients: ${lines.join(", ") || "unknown"}
Steps:
${stepText || "(not provided)"}

Return ONLY valid JSON:
{
  "tips": ["2-3 short cooking tips"],
  "swaps": [
    { "ingredient": "name from recipe", "alternative": "easy substitute" }
  ]
}

Rules:
- tips: actionable, friendly, under 25 words each
- swaps: 1-3 items max, only for ingredients in the list
- No nutrition or calorie advice.`);

    if (result.error) return { error: result.error };

    const p = result.data;
    return {
      tips: Array.isArray(p.tips) ? p.tips.map(String).slice(0, 3) : [],
      swaps: Array.isArray(p.swaps)
        ? p.swaps.slice(0, 3).map((s) => ({
            ingredient: String(s.ingredient ?? "").trim(),
            alternative: String(s.alternative ?? "").trim(),
          }))
        : [],
    };
  } catch (err) {
    throw err;
  }
}

module.exports = {
  estimateNutrition,
  estimateAllIngredients,
  analyzeRecipe,
  suggestRecipeCopy,
  suggestMealIdeas,
  getCookingTips,
  isConfigured,
};
