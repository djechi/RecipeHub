/** USDA food item from search API */
export type UsdaFood = {
  id: string;
  name: string;
  category: string;
  fdcId: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  source: "usda";
};
