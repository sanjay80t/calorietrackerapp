import type { Food } from "./types.ts";

// Approximate values for typical portions. Recipes vary, especially cooked dishes.
export const FOODS: readonly Food[] = [
  { id: "chicken-breast-cooked", name: "Chicken Breast (cooked)", serving: "100 g", calories: 165, protein: 31, carbs: 0, fat: 3.6 },
  { id: "chicken-curry", name: "Chicken Curry", serving: "1 cup (240 g)", calories: 290, protein: 25, carbs: 8, fat: 18 },
  { id: "white-rice-cooked", name: "White Rice (cooked)", serving: "1 cup (158 g)", calories: 205, protein: 4.3, carbs: 45, fat: 0.4 },
  { id: "brown-rice-cooked", name: "Brown Rice (cooked)", serving: "1 cup (195 g)", calories: 216, protein: 5, carbs: 45, fat: 1.8 },
  { id: "egg-boiled", name: "Egg (boiled)", serving: "1 large (50 g)", calories: 78, protein: 6.3, carbs: 0.6, fat: 5.3 },
  { id: "omelette", name: "Omelette", serving: "2 eggs", calories: 190, protein: 13, carbs: 1.5, fat: 15 },
  { id: "banana", name: "Banana", serving: "1 medium (118 g)", calories: 105, protein: 1.3, carbs: 27, fat: 0.4 },
  { id: "apple", name: "Apple", serving: "1 medium (182 g)", calories: 95, protein: 0.5, carbs: 25, fat: 0.3 },
  { id: "idli", name: "Idli", serving: "2 pieces (80 g)", calories: 120, protein: 4, carbs: 25, fat: 0.5 },
  { id: "dosa-plain", name: "Dosa (plain)", serving: "1 medium (80 g)", calories: 168, protein: 4, carbs: 29, fat: 3.7 },
  { id: "sambar", name: "Sambar", serving: "1 cup (240 g)", calories: 150, protein: 7, carbs: 22, fat: 4 },
  { id: "dal-rice", name: "Dal Rice", serving: "1 plate (300 g)", calories: 390, protein: 13, carbs: 70, fat: 6 },
  { id: "dal-tadka", name: "Dal Tadka", serving: "1 cup (240 g)", calories: 230, protein: 12, carbs: 30, fat: 7 },
  { id: "chapati-roti", name: "Chapati (Roti)", serving: "1 piece (40 g)", calories: 120, protein: 3.5, carbs: 18, fat: 3.7 },
  { id: "paneer", name: "Paneer", serving: "100 g", calories: 296, protein: 18, carbs: 4.5, fat: 22 },
  { id: "vegetable-biryani", name: "Vegetable Biryani", serving: "1 plate (300 g)", calories: 420, protein: 9, carbs: 68, fat: 12 },
  { id: "chicken-biryani", name: "Chicken Biryani", serving: "1 plate (350 g)", calories: 550, protein: 28, carbs: 65, fat: 19 },
  { id: "poha", name: "Poha", serving: "1 plate (200 g)", calories: 270, protein: 5, carbs: 46, fat: 7 },
  { id: "upma", name: "Upma", serving: "1 plate (200 g)", calories: 250, protein: 6, carbs: 36, fat: 9 },
  { id: "samosa", name: "Samosa", serving: "1 piece (100 g)", calories: 262, protein: 4, carbs: 32, fat: 13 },
  { id: "curd-plain-yogurt", name: "Curd (plain yogurt)", serving: "1 cup (245 g)", calories: 150, protein: 8.5, carbs: 11, fat: 8 },
  { id: "milk-whole", name: "Milk (whole)", serving: "1 cup (244 g)", calories: 149, protein: 7.7, carbs: 12, fat: 8 },
  { id: "burger", name: "Burger", serving: "1 burger (200 g)", calories: 500, protein: 25, carbs: 40, fat: 26 },
  { id: "pizza-cheese", name: "Pizza (cheese)", serving: "1 slice (107 g)", calories: 285, protein: 12, carbs: 36, fat: 10 },
  { id: "french-fries", name: "French Fries", serving: "1 medium (117 g)", calories: 365, protein: 4, carbs: 48, fat: 17 },
  { id: "sushi", name: "Sushi", serving: "6 pieces (150 g)", calories: 250, protein: 9, carbs: 48, fat: 2 },
  { id: "fried-rice", name: "Fried Rice", serving: "1 cup (200 g)", calories: 330, protein: 9, carbs: 48, fat: 11 },
  { id: "noodles-stir-fried", name: "Noodles (stir-fried)", serving: "1 plate (250 g)", calories: 450, protein: 11, carbs: 62, fat: 17 },
  { id: "pasta-with-tomato-sauce", name: "Pasta with Tomato Sauce", serving: "1 plate (250 g)", calories: 360, protein: 12, carbs: 66, fat: 5 },
  { id: "sandwich-vegetable", name: "Sandwich (vegetable)", serving: "1 sandwich (150 g)", calories: 260, protein: 8, carbs: 38, fat: 9 },
  { id: "oatmeal-cooked", name: "Oatmeal (cooked)", serving: "1 cup (234 g)", calories: 166, protein: 6, carbs: 28, fat: 3.6 },
  { id: "bread-whole-wheat", name: "Bread (whole wheat)", serving: "1 slice (32 g)", calories: 81, protein: 4, carbs: 14, fat: 1.1 },
  { id: "peanut-butter", name: "Peanut Butter", serving: "1 tbsp (16 g)", calories: 94, protein: 4, carbs: 3, fat: 8 },
  { id: "almonds", name: "Almonds", serving: "28 g (about 23)", calories: 164, protein: 6, carbs: 6, fat: 14 },
  { id: "salmon-cooked", name: "Salmon (cooked)", serving: "100 g", calories: 208, protein: 20, carbs: 0, fat: 13 },
  { id: "potato-boiled", name: "Potato (boiled)", serving: "1 medium (150 g)", calories: 130, protein: 2.8, carbs: 30, fat: 0.2 },
  { id: "green-salad", name: "Green Salad", serving: "1 bowl (150 g)", calories: 35, protein: 2, carbs: 7, fat: 0.3 },
];

export function findFood(id: string): Food | undefined {
  return FOODS.find((food) => food.id === id);
}

/** Every word in the query must appear in the food name. */
export function searchFoods(query: string): readonly Food[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return FOODS.filter((food) => words.every((word) => food.name.toLowerCase().includes(word)));
}
