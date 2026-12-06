// Задание 1:
import type { Category, NewRecipe, Recipe, RecipeDraft, RecipeFilter, SortOrder, RecipeUpdate } from "./types.js";
import { withRetry } from "./retry.js";
import { isCategory } from "./parse.js";

import { debounce } from "./debounce.js";

import { addRecentRecipe, getRecentRecipes } from "./recent.js"

import {
  fetchRecipes,
  createRecipeOnServer,
  setFavorite,
  deleteRecipeOnServer,
  updateRecipeOnServer
} from "./api.js";
import { type LoadState, assertNever, errorMessage } from "./state.js";

import {
  sortRecipes,
  createRecipe,
  deleteRecipe,
  filterRecipes,
  toggleFavorite,
  // Задание 1
  sortRecipesByTime,
  // Задание 3
  getCategoryCounts,
  // Задание 7
  updateRecipe,
  addReviewToRecipe,
  toggleReviewLike,
  deleteReviewFromRecipe,
  paginate
} from "./recipes.js";

import {
  searchInput,
  categoryFilter,
  favoritesOnly,
  recipeForm,
  recipeList,
  formMessage,
  resultsCount,
  renderRecipes,
  // Задание 1
  sortSelect,
  // Задание 2
  quickOnly,
  // Задание 5
  resetFiltersBtn,
  // Задание 6
  imageInput,
  // Задание 7
  titleInput,
  categoryInput,
  servingsInput,
  timeInput,
  ingredientsInput,
  instructionsInput,
  formSubmitBtn,
  // Задание 3
  updateCategoryFilterOptions,
  renderMessage,
  retryButton,
  sortKeySelect,
  sortDirectionSelect,
  editRecipeForm, editRecipeId, editRecipeTitle, editRecipeCategory, editRecipeServings, editRecipeTime, editRecipeIngredients, editRecipeInstructions, editMessage, cancelEditButton,
  pagination, prevPageButton, nextPageButton, pageInfo,
   recentRecipesContainer, renderRecentRecipes
} from "./ui.js";


let editFormDirty = false;

let recipes: Recipe[] = [];

let state: LoadState = { status: "loading" };

let currentPage = 1;
const PAGE_SIZE = 6;

function setState(next: LoadState): void {
  state = next;
  render();
}

function updateRecipes(change: (list: Recipe[]) => Recipe[]): void {
  if (state.status !== "success") return;
  setState({ status: "success", recipes: change(state.recipes) });
}


// Задание 7
let editingRecipeId: string | null = null;

function getFilter(): RecipeFilter {
  return {
    query: searchInput.value,
    category: categoryFilter.value as Category | "Все",
    favoritesOnly: favoritesOnly.checked,
    // Задание 2:
    quickOnly: quickOnly.checked
  };
}


function render(): void {
  retryButton.hidden = state.status !== "error";
  switch (state.status) {
    case "loading":
      renderMessage("Загружаем рецепты...");
      break;

    case "error":
      renderMessage(`Не удалось загрузить: ${state.message}`);
      break;

    case "success": {
     
      updateCategoryFilterOptions(getCategoryCounts(state.recipes));

      renderRecentRecipes(getRecentRecipes(state.recipes));

      const filtered = filterRecipes(state.recipes, getFilter());

      // Задание 1 - сортировка по времени
      let result = sortRecipesByTime(filtered, sortSelect.value as SortOrder);

      const sortKey = sortKeySelect.value;
      const sortDir = sortDirectionSelect.value === "desc" ? "desc" : "asc";

      if (sortKey === "title" || sortKey === "servings" || sortKey === "cookingTime") {
        result = sortRecipes(result, sortKey, sortDir);
      }

      const totalPages = Math.max(1, Math.ceil(result.length / PAGE_SIZE));
      currentPage = Math.min(currentPage, totalPages);
      const visibleRecipes = paginate(result, currentPage, PAGE_SIZE);

      renderRecipes(visibleRecipes);
      pagination.hidden = result.length <= PAGE_SIZE;
      pageInfo.textContent = `Страница ${currentPage} из ${totalPages}`;
      prevPageButton.disabled = currentPage === 1;
      nextPageButton.disabled = currentPage === totalPages;
      break;
    }

    default:
      assertNever(state);
  }
}






let controller: AbortController | undefined;

async function search(): Promise<void> {
  controller?.abort();
  controller = new AbortController();
  const { signal } = controller;

  try {
    const recipes = await fetchRecipes(searchInput.value, signal);
    currentPage = 1; // Пагинация: сбрасываем страницу при новом поисковом запросе
    setState({ status: "success", recipes });
  } catch (error: unknown) {
    if (error instanceof DOMException && error.name === "AbortError") {
      return;
    }
    setState({ status: "error", message: errorMessage(error) });
  }
}

searchInput.addEventListener(
  "input",
  debounce(() => void search(), 300)
);

categoryFilter.addEventListener("change", () => {
  currentPage = 1; 
  render();
});

sortKeySelect.addEventListener("change", () => {
  currentPage = 1; 
  render();
});

sortDirectionSelect.addEventListener("change", () => {
  currentPage = 1; 
  render();
});

favoritesOnly.addEventListener("change", () => {
  currentPage = 1; 
  render();
});

retryButton.addEventListener("click", () => void init());

// Задание 1
sortSelect.addEventListener("change", () => {
  currentPage = 1; 
  render();
});

// Задание 2
quickOnly.addEventListener("change", () => {
  currentPage = 1; 
  render();
});

// Задание 5
resetFiltersBtn.addEventListener("click", () => {
  searchInput.value = "";
  categoryFilter.value = "Все";
  sortSelect.value = "none";
  favoritesOnly.checked = false;
  quickOnly.checked = false;
  currentPage = 1; 
  render();
});


prevPageButton.addEventListener("click", () => {
  if (currentPage > 1) {
    currentPage -= 1;
    render();
  }
});

nextPageButton.addEventListener("click", () => {
  currentPage += 1;
  render();
});


function showRecipeDetails(id: string): void {
  if (state.status !== "success") return;
  const recipe = state.recipes.find((item) => item.id === id);
  if (!recipe) return;

  addRecentRecipe(recipe.id);
  renderRecentRecipes(getRecentRecipes(state.recipes));

  window.alert(
    `${recipe.title}\n\n` +
    `Категория: ${recipe.category}\n` +
    `Время: ${recipe.cookingTime} мин.\n` +
    `Порций: ${recipe.servings}\n\n` +
    `Ингредиенты:\n${recipe.ingredients.join("\n")}\n\n` +
    `Приготовление:\n${recipe.instructions}`
  );
}


// Вынесли открытие формы редактирования в отдельную функцию
function openEditForm(recipe: Recipe): void {
  editFormDirty = false;
  editRecipeId.value = recipe.id;
  editRecipeTitle.value = recipe.title;
  editRecipeCategory.value = recipe.category;
  editRecipeServings.value = String(recipe.servings);
  editRecipeTime.value = String(recipe.cookingTime);
  editRecipeIngredients.value = recipe.ingredients.join(", ");
  editRecipeInstructions.value = recipe.instructions;
  editMessage.textContent = "";
  editRecipeForm.hidden = false;
  editRecipeForm.scrollIntoView({ behavior: "smooth", block: "center" });
}

editRecipeForm.addEventListener("input", () => {
  editFormDirty = true;
});



function closeEditForm(): void {
  editFormDirty = false;
  editRecipeForm.reset();
  editRecipeForm.hidden = true;
  editMessage.textContent = "";
}


recipeList.addEventListener("click", async (event: MouseEvent) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;

  const button = target.closest<HTMLButtonElement>("button[data-action]");
  if (!button || state.status !== "success") return;

  const action = button.dataset.action;

  // Доп. блок отзывов: Обработка клика по лайку отзыва
  if (action === "like-review") {
    const recipeId = button.dataset.recipeId;
    const reviewId = button.dataset.reviewId;
    if (recipeId && reviewId) {
      updateRecipes((list) => toggleReviewLike(list, recipeId, reviewId));
    }
    return;
  }

  // Доп. блок отзывов: Удаление отзыва
  if (action === "delete-review") {
    const recipeId = button.dataset.recipeId;
    const reviewId = button.dataset.reviewId;
    if (recipeId && reviewId) {
      const isConfirmed = window.confirm("Вы уверены, что хотите удалить этот отзыв?");
      if (!isConfirmed) return;

      updateRecipes((list) => deleteReviewFromRecipe(list, recipeId, reviewId));
    }
    return;
  }

  const id = button.dataset.id;
  if (!id) return;

  if (action === "details") {
    showRecipeDetails(id);
    return;
  }

  recentRecipesContainer.addEventListener("click", (event: MouseEvent) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;
  const button = target.closest<HTMLButtonElement>('button[data-action="details"]');
  const id = button?.dataset.id;
  if (id) {
    showRecipeDetails(id);
  }
});

  try {
    if (action === "favorite") {
      const current = state.recipes.find((recipe) => recipe.id === id);
      if (!current) return;

      const updated = await setFavorite(id, !current.favorite);
      updateRecipes((list) =>
        list.map((recipe) => (recipe.id === updated.id ? updated : recipe))
      );
    } else if (action === "delete") {
      // Задание 4
      const isConfirmed = window.confirm("Вы уверены, что хотите удалить этот рецепт?");
      if (!isConfirmed) return;

      await deleteRecipeOnServer(id);
      updateRecipes((list) => deleteRecipe(list, id));

      if (editingRecipeId === id) {
        editingRecipeId = null;
        recipeForm.reset();
        formSubmitBtn.textContent = "Сохранить рецепт";
      }
    }
    else if (action === "edit") {
      const current = state.recipes.find((recipe) => recipe.id === id);
      if (!current) return;

      openEditForm(current);
    }
  } catch (error: unknown) {
    formMessage.className = "error";
    formMessage.textContent = `Не удалось выполнить действие: ${errorMessage(error)}`;
  }
});

// Доп. блок отзывов: Отправка формы отзыва
recipeList.addEventListener("submit", (event: SubmitEvent) => {
  const target = event.target;
  if (!(target instanceof HTMLFormElement) || !target.classList.contains("review-form")) return;

  event.preventDefault();
  const recipeId = target.dataset.recipeId;
  if (!recipeId) return;

  const authorInput = target.querySelector<HTMLInputElement>("input[name='reviewAuthor']");
  const textInput = target.querySelector<HTMLTextAreaElement>("textarea[name='reviewText']");

  if (!authorInput || !textInput) return;

  const author = authorInput.value.trim();
  const text = textInput.value.trim();

  if (!author || !text) return;

  updateRecipes((list) => addReviewToRecipe(list, recipeId, author, text));
});



cancelEditButton.addEventListener("click", () => {
  if (
    editFormDirty &&
    !window.confirm("Отменить редактирование? Несохранённые изменения пропадут.")
  ) {
    return;
  }
  closeEditForm();
});

editRecipeForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (state.status !== "success") return;

  const category = editRecipeCategory.value;
  if (!isCategory(category)) return;

  const id = editRecipeId.value;
  const changes: RecipeUpdate = {
    title: editRecipeTitle.value.trim(),
    category,
    servings: Number(editRecipeServings.value),
    cookingTime: Number(editRecipeTime.value),
    ingredients: editRecipeIngredients.value
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean),
    instructions: editRecipeInstructions.value.trim()
  };

  try {
    const updated = await updateRecipeOnServer(id, changes);
    updateRecipes((list) =>
      list.map((recipe) => (recipe.id === id ? updated : recipe))
    );
    editFormDirty = false;
    closeEditForm();
    formMessage.textContent = "Изменения сохранены.";
  } catch (error: unknown) {
    editMessage.textContent = errorMessage(error);
  }
});

window.addEventListener("beforeunload", (event: BeforeUnloadEvent) => {
  if (!editFormDirty) return;
  event.preventDefault();
  event.returnValue = "";
});

recipeForm.addEventListener("submit", async (event: SubmitEvent) => {
  event.preventDefault();

  const title = titleInput.value.trim();
  const servings = Number(servingsInput.value);
  const cookingTime = Number(timeInput.value);
  const ingredients = ingredientsInput.value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  const instructions = instructionsInput.value.trim();

  // Задание 6
  const imageUrl = imageInput.value.trim();

  if (!title || !instructions || ingredients.length === 0) {
    formMessage.className = "error";
    formMessage.textContent = "Заполните все поля формы.";
    return;
  }


  const category = categoryInput.value;
  if (!isCategory(category)) {
    formMessage.className = "error";
    formMessage.textContent = "Выберите категорию из списка.";
    return;
  }


  if (!Number.isFinite(servings) || servings < 1 || servings > 30) {
    formMessage.className = "error";
    formMessage.textContent = "Количество порций должно быть от 1 до 30.";
    return;
  }

  if (!Number.isFinite(cookingTime) || cookingTime < 1 || cookingTime > 600) {
    formMessage.className = "error";
    formMessage.textContent = "Время должно быть от 1 до 600 минут.";
    return;
  }

  const draft: RecipeDraft = {
    title,
    category,
    servings,
    cookingTime,
    ingredients,
    instructions,
    // Задание 6
    ...(imageUrl ? { imageUrl } : {})
  };

  // Задание 7
  if (editingRecipeId !== null) {
    const idToUpdate = editingRecipeId;
    updateRecipes((list) => updateRecipe(list, idToUpdate, draft));
    editingRecipeId = null;
    formSubmitBtn.textContent = "Сохранить рецепт";
    formMessage.className = "success";
    formMessage.textContent = "Рецепт обновлен.";
    recipeForm.reset();
    return;
  }


  const newRecipe: NewRecipe = { ...draft, favorite: false, reviews: [] };

  try {
    const created = await createRecipeOnServer(newRecipe);
    updateRecipes((list) => [created, ...list]);
    recipeForm.reset();
    formMessage.className = "success";
    formMessage.textContent = "Рецепт добавлен.";
  } catch (error: unknown) {
    formMessage.className = "error";
    formMessage.textContent = `Не удалось сохранить рецепт: ${errorMessage(error)}`;
  }
});


async function init(): Promise<void> {

  setState({ status: "loading" });
  try {
    const recipes = await withRetry(() => fetchRecipes(), 3, 1000);
    setState({ status: "success", recipes });
  } catch (error: unknown) {
    setState({ status: "error", message: errorMessage(error) });
  }
}

void init();