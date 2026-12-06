export const  CATEGORIES = ["Завтрак", "Обед", "Ужин", "Десерт"] as const;
export type Category = (typeof CATEGORIES)[number];

export type RecipeSortValue =
  | Recipe["title"]
  | Recipe["servings"]
  | Recipe["cookingTime"];

export type CategoryLabels = Record<Category, string>;

// Задание 1
export type SortOrder = "none" | "asc" | "desc";

// ДОП Интерфейс отзыва Review 
export interface Review {
  readonly id: string;
  author: string;
  text: string;
  likes: number;     // ДОП - Количество лайков
  liked: boolean;    // ДОП - лайк
}

export interface Recipe {
  readonly id: string;
  title: string;
  category: Category;
  servings: number;
  cookingTime: number;
  ingredients: string[];
  instructions: string;
  favorite: boolean;
  // Задание 6
  imageUrl?: string;

  // ДОП Список отзывов в Recipe 
  reviews: Review[];
}

// Задание 7
export type RecipeDraft = Omit<Recipe, "id" | "favorite" | "reviews">;

export type NewRecipe = Omit<Recipe, "id">;
export type RecipeUpdate = Partial<Omit<Recipe, "id">>;


export type RecipeFilter = {
  query: string;
  category: Category | "Все";
  favoritesOnly: boolean;
  // Задание 2
  quickOnly: boolean;
};

export type RecipeSortKey = 
|"title" 
| "servings" 
| "cookingTime";

export type RecipeCardData = Pick<Recipe, "id" | "title" | "category">;
export type RecipeWithoutId = Omit<Recipe, "id">;
export type ReadonlyRecipe = Readonly<Recipe>;
export type CategoryCounts = Record<Category, number>;
export type EditableRecipeFields = Exclude<keyof Recipe, "id">;
export type MainRecipeFields = Extract<keyof Recipe, "title" | "category">;