export type CatalogIngredient = {
  id: string;
  name: string;
  category: string;
  defaultPrice: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  source?: "local" | "usda";
  fdcId?: number;
};

export const INGREDIENT_CATEGORIES = [
  "Protein",
  "Produce",
  "Dairy",
  "Grains",
  "Pantry",
  "Spices",
] as const;

export const INGREDIENT_CATALOG: CatalogIngredient[] = [
  { id: "chicken-breast", name: "Chicken Breast", category: "Protein", defaultPrice: 4.99, calories: 165, protein: 31, carbs: 0, fat: 3.6 },
  { id: "ground-beef", name: "Ground Beef", category: "Protein", defaultPrice: 5.49, calories: 250, protein: 26, carbs: 0, fat: 17 },
  { id: "salmon", name: "Salmon Fillet", category: "Protein", defaultPrice: 8.99, calories: 208, protein: 20, carbs: 0, fat: 13 },
  { id: "eggs", name: "Eggs", category: "Protein", defaultPrice: 3.29, calories: 78, protein: 6, carbs: 0.6, fat: 5 },
  { id: "tofu", name: "Firm Tofu", category: "Protein", defaultPrice: 2.99, calories: 94, protein: 10, carbs: 2, fat: 6 },
  { id: "rice", name: "White Rice", category: "Grains", defaultPrice: 2.49, calories: 205, protein: 4, carbs: 45, fat: 0.4 },
  { id: "pasta", name: "Pasta", category: "Grains", defaultPrice: 1.99, calories: 220, protein: 8, carbs: 43, fat: 1.3 },
  { id: "bread", name: "Bread Loaf", category: "Grains", defaultPrice: 2.79, calories: 80, protein: 3, carbs: 15, fat: 1 },
  { id: "tomato", name: "Tomatoes", category: "Produce", defaultPrice: 1.99, calories: 22, protein: 1, carbs: 5, fat: 0.2 },
  { id: "onion", name: "Onion", category: "Produce", defaultPrice: 0.89, calories: 40, protein: 1, carbs: 9, fat: 0.1 },
  { id: "garlic", name: "Garlic", category: "Produce", defaultPrice: 0.69, calories: 4, protein: 0.2, carbs: 1, fat: 0 },
  { id: "spinach", name: "Spinach", category: "Produce", defaultPrice: 2.49, calories: 23, protein: 3, carbs: 4, fat: 0.4 },
  { id: "bell-pepper", name: "Bell Pepper", category: "Produce", defaultPrice: 1.49, calories: 31, protein: 1, carbs: 6, fat: 0.3 },
  { id: "avocado", name: "Avocado", category: "Produce", defaultPrice: 1.99, calories: 160, protein: 2, carbs: 9, fat: 15 },
  { id: "milk", name: "Milk", category: "Dairy", defaultPrice: 3.49, calories: 103, protein: 8, carbs: 12, fat: 2.4 },
  { id: "cheese", name: "Cheddar Cheese", category: "Dairy", defaultPrice: 4.29, calories: 113, protein: 7, carbs: 0.4, fat: 9 },
  { id: "butter", name: "Butter", category: "Dairy", defaultPrice: 3.99, calories: 102, protein: 0.1, carbs: 0, fat: 12 },
  { id: "olive-oil", name: "Olive Oil", category: "Pantry", defaultPrice: 6.99, calories: 119, protein: 0, carbs: 0, fat: 14 },
  { id: "soy-sauce", name: "Soy Sauce", category: "Pantry", defaultPrice: 2.99, calories: 8, protein: 1, carbs: 1, fat: 0 },
  { id: "flour", name: "All-Purpose Flour", category: "Pantry", defaultPrice: 2.29, calories: 110, protein: 3, carbs: 23, fat: 0.3 },
  { id: "sugar", name: "Sugar", category: "Pantry", defaultPrice: 2.19, calories: 49, protein: 0, carbs: 13, fat: 0 },
  { id: "salt", name: "Salt", category: "Spices", defaultPrice: 0.99, calories: 0, protein: 0, carbs: 0, fat: 0 },
  { id: "black-pepper", name: "Black Pepper", category: "Spices", defaultPrice: 1.49, calories: 6, protein: 0.3, carbs: 1.5, fat: 0.1 },
  { id: "paprika", name: "Paprika", category: "Spices", defaultPrice: 1.99, calories: 6, protein: 0.3, carbs: 1.2, fat: 0.3 },
  { id: "cumin", name: "Cumin", category: "Spices", defaultPrice: 1.79, calories: 8, protein: 0.4, carbs: 0.9, fat: 0.5 },
  { id: "beans", name: "Black Beans", category: "Pantry", defaultPrice: 1.29, calories: 114, protein: 8, carbs: 20, fat: 0.5 },
  { id: "potato", name: "Potatoes", category: "Produce", defaultPrice: 2.99, calories: 77, protein: 2, carbs: 17, fat: 0.1 },
  { id: "broccoli", name: "Broccoli", category: "Produce", defaultPrice: 2.29, calories: 31, protein: 3, carbs: 6, fat: 0.3 },
  { id: "lemon", name: "Lemon", category: "Produce", defaultPrice: 0.79, calories: 17, protein: 0.6, carbs: 5, fat: 0.2 },
  { id: "honey", name: "Honey", category: "Pantry", defaultPrice: 5.49, calories: 64, protein: 0.1, carbs: 17, fat: 0 },
];
