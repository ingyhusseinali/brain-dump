import { useState } from "react";
import { dishEmoji, ingredientEmoji, parseRecipe } from "../lib/food";
import { RECIPE_BOOK, TAG_LABEL, type BookRecipe, type RecipeTag } from "../lib/recipeBook";
import type { Output } from "../lib/library";

type Filter = "all" | "mine" | RecipeTag;

/** All recipes in one colourful grid: the ones they saved, plus the built-in book. */
export function Recipes({
  outputs,
  onOpenOutput,
  onOpenBook,
  onBack,
}: {
  outputs: Output[];
  onOpenOutput: (id: string) => void;
  onOpenBook: (r: BookRecipe) => void;
  onBack: () => void;
}) {
  const [filter, setFilter] = useState<Filter>("all");
  const mine = outputs.filter((o) => o.type === "recipe");
  const savedTitles = new Set(mine.map((o) => o.title));
  const book = RECIPE_BOOK.filter((r) => !savedTitles.has(r.title) && (filter === "all" || (filter !== "mine" && r.tags.includes(filter))));
  const showMine = filter === "all" || filter === "mine";

  const card = (key: string, title: string, content: string, onClick: () => void, badge?: string) => {
    const p = parseRecipe(content);
    return (
      <li key={key}>
        <button className="recipe-tile" onClick={onClick}>
          <span className="recipe-tile-dish" aria-hidden>
            {dishEmoji(title)}
          </span>
          <span className="recipe-tile-title" dir="auto">
            {title}
          </span>
          <span className="recipe-tile-ings" aria-hidden>
            {p.ingredients.slice(0, 5).map((i, n) => (
              <span key={n}>{ingredientEmoji(i.name)}</span>
            ))}
          </span>
          <span className="recipe-tile-meta">{badge ?? p.meta[0] ?? ""}</span>
        </button>
      </li>
    );
  };

  return (
    <div className="page recipes-page">
      <header className="screen-head">
        <button className="back" onClick={onBack} aria-label="Back">
          ‹
        </button>
        <h1>
          <span className="head-icon" aria-hidden>
            🍳
          </span>{" "}
          Recipes
        </h1>
      </header>
      <div className="chips" role="group" aria-label="Filter">
        {(["all", "mine", "egyptian", "quick", "healthy", "sweet"] as Filter[]).map((f) => (
          <button key={f} className={`pill ${filter === f ? "is-on" : ""}`} onClick={() => setFilter(f)}>
            {f === "all" ? "All" : f === "mine" ? `⭐ Mine (${mine.length})` : TAG_LABEL[f]}
          </button>
        ))}
      </div>

      {showMine && mine.length > 0 && (
        <>
          <h2 className="section-title">⭐ Your recipes</h2>
          <ul className="recipe-grid">{mine.map((o) => card(o.id, o.title, o.content, () => onOpenOutput(o.id), o.last_cooked_on ? "Cooked before 🍳" : undefined))}</ul>
        </>
      )}
      {filter !== "mine" && (
        <>
          <h2 className="section-title">📖 Recipe book</h2>
          <ul className="recipe-grid">{book.map((r) => card(r.slug, r.title, r.content, () => onOpenBook(r)))}</ul>
        </>
      )}
      {filter === "mine" && !mine.length && <p className="empty">Save one from the book with ⭐, or dump a recipe, a screenshot or a link.</p>}
    </div>
  );
}
