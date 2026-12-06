import { CATEGORIES, type Category, type Recipe } from "./types.js";

export function isCategory(value: unknown): value is Category {
  return CATEGORIES.some((category) => category === value);
}

function isNumberInRange(
  value: unknown,
  min: number,
  max: number
): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= min &&
    value <= max
  );
}

// импорт допа блок отзывов
import type {Review } from "./types.js";



// валидация 1от для доп. блок отзывов
function isReview(value: unknown): value is Review {
  if (typeof value !== "object" || value === null) return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.id === "string" &&
    typeof item.author === "string" &&
    typeof item.text === "string" &&
    typeof item.likes === "number" &&
    typeof item.liked === "boolean"
  );
}
function isRecipe(value: unknown): value is Recipe {
  if (typeof value !== "object" || value === null) return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.id === "string" &&
    typeof item.title === "string" &&
    isCategory(item.category) && 
    isNumberInRange(item.servings, 1, 30) && 
    isNumberInRange(item.cookingTime, 1, 600) && 
    Array.isArray(item.ingredients) &&
    item.ingredients.every((x: unknown) => typeof x === "string") &&
    typeof item.instructions === "string" &&
    typeof item.favorite === "boolean" &&
    // Задание 6
    (item.imageUrl === undefined || typeof item.imageUrl === "string") &&


    // валидация массива всех доп. блок отзывов
    (item.reviews === undefined || (Array.isArray(item.reviews) && item.reviews.every(isReview)))
  );
}
export function parseRecipes(data: unknown): Recipe[] {
  if (!Array.isArray(data) || !data.every(isRecipe)) {
    throw new Error("Сервер вернул данные неожиданного формата");
  }
  return data;
}

export function parseRecipe(data: unknown): Recipe {
  if (!isRecipe(data)) {
    throw new Error("Сервер вернул данные неожиданного формата");
  }
  return data;
}