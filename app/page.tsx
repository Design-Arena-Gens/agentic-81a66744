"use client";

import { useMemo, useState } from "react";
import { useSwipeable } from "react-swipeable";
import styles from "./page.module.css";
import { foodIdeas, type GroceryItem } from "../lib/foods";

const categoryLabels: Record<GroceryItem["category"], string> = {
  produce: "Produce",
  protein: "Protein",
  pantry: "Pantry",
  dairy: "Dairy",
  frozen: "Frozen",
  bakery: "Bakery",
  spices: "Spices"
};

const categoryAccent: Record<GroceryItem["category"], string> = {
  produce: "#10b981",
  protein: "#ef4444",
  pantry: "#6366f1",
  dairy: "#f59e0b",
  frozen: "#0ea5e9",
  bakery: "#d946ef",
  spices: "#f97316"
};

type AggregatedIngredient = {
  name: string;
  quantities: string[];
  fromMeals: string[];
};

type GroupedGroceries = Record<
  GroceryItem["category"],
  {
    meals: string[];
    ingredients: AggregatedIngredient[];
  }
>;

const totalFoodCount = foodIdeas.length;

export default function HomePage() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [acceptedMeals, setAcceptedMeals] = useState<GroceryItem[]>([]);
  const [swipeDelta, setSwipeDelta] = useState(0);

  const processedCount = Math.min(currentIndex, totalFoodCount);
  const progressValue = Math.round((processedCount / totalFoodCount) * 100);
  const activeFood = foodIdeas[currentIndex];

  const listByCategory = useMemo(() => {
    const grouped: GroupedGroceries = {
      produce: { meals: [], ingredients: [] },
      protein: { meals: [], ingredients: [] },
      pantry: { meals: [], ingredients: [] },
      dairy: { meals: [], ingredients: [] },
      frozen: { meals: [], ingredients: [] },
      bakery: { meals: [], ingredients: [] },
      spices: { meals: [], ingredients: [] }
    };

    const ingredientMap = new Map<
      GroceryItem["category"],
      Map<string, AggregatedIngredient>
    >();

    acceptedMeals.forEach((meal) => {
      const categoryMap = ingredientMap.get(meal.category) ?? new Map();
      if (!ingredientMap.has(meal.category)) {
        ingredientMap.set(meal.category, categoryMap);
      }
      grouped[meal.category].meals.push(meal.name);

      meal.ingredients.forEach((ingredient) => {
        const key = ingredient.name.toLowerCase();
        const existing = categoryMap.get(key);

        if (existing) {
          existing.quantities.push(ingredient.quantity);
          if (!existing.fromMeals.includes(meal.name)) {
            existing.fromMeals.push(meal.name);
          }
        } else {
          categoryMap.set(key, {
            name: ingredient.name,
            quantities: [ingredient.quantity],
            fromMeals: [meal.name]
          });
        }
      });
    });

    ingredientMap.forEach((map, category) => {
      grouped[category].ingredients = Array.from(map.values()).sort((a, b) =>
        a.name.localeCompare(b.name)
      );
    });

    return grouped;
  }, [acceptedMeals]);

  const hasCompletedDeck = currentIndex >= totalFoodCount;

  const handleDecision = (shouldAdd: boolean) => {
    if (!activeFood) {
      return;
    }

    if (shouldAdd) {
      setAcceptedMeals((prev) => [...prev, activeFood]);
    }

    setCurrentIndex((prev) => prev + 1);
    setSwipeDelta(0);
  };

  const swipeHandlers = useSwipeable({
    onSwiping: ({ deltaX }) => {
      setSwipeDelta(deltaX);
    },
    onSwipedLeft: () => {
      handleDecision(false);
    },
    onSwipedRight: () => {
      handleDecision(true);
    },
    onSwiped: () => {
      setSwipeDelta(0);
    },
    preventScrollOnSwipe: true,
    trackMouse: true,
    delta: 50
  });

  const cardTransform = `translateX(${swipeDelta}px) rotate(${swipeDelta * 0.04}deg)`;
  const acceptHintOpacity = Math.min(Math.max(swipeDelta / 120, 0), 1);
  const rejectHintOpacity = Math.min(Math.max(-swipeDelta / 120, 0), 1);

  const completionSummary = useMemo(() => {
    if (!hasCompletedDeck) {
      return [] as AggregatedIngredient[];
    }

    const map = new Map<string, AggregatedIngredient>();

    acceptedMeals.forEach((meal) => {
      meal.ingredients.forEach((ingredient) => {
        const key = ingredient.name.toLowerCase();
        const existing = map.get(key);

        if (existing) {
          existing.quantities.push(ingredient.quantity);
          if (!existing.fromMeals.includes(meal.name)) {
            existing.fromMeals.push(meal.name);
          }
        } else {
          map.set(key, {
            name: ingredient.name,
            quantities: [ingredient.quantity],
            fromMeals: [meal.name]
          });
        }
      });
    });

    return Array.from(map.values()).sort((a, b) =>
      a.name.localeCompare(b.name)
    );
  }, [acceptedMeals, hasCompletedDeck]);

  const resetFlow = () => {
    setAcceptedMeals([]);
    setCurrentIndex(0);
    setSwipeDelta(0);
  };

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>Swipe Your Weekly Grocery Stack</h1>
        <p className={styles.subtitle}>
          Swipe right to keep a meal, left to skip it. We will consolidate every
          ingredient into a tidy grocery list tailored to the meals you love.
        </p>
        <div className={styles.progress}>
          <div className={styles.progressBar}>
            <div
              className={styles.progressFill}
              style={{ width: `${progressValue}%` }}
            />
          </div>
          <span>
            {processedCount} / {totalFoodCount} curated
          </span>
        </div>
      </header>

      <section className={styles.content}>
        <div className={styles.cardArea}>
          {!hasCompletedDeck && activeFood ? (
            <div
              className={styles.cardWrapper}
              style={{ transform: cardTransform }}
              {...swipeHandlers}
            >
              <div className={styles.cardHeader}>
                <span
                  className={styles.badge}
                  style={{ background: `${categoryAccent[activeFood.category]}22` }}
                >
                  {categoryLabels[activeFood.category]}
                </span>
                <h2 className={styles.cardTitle}>{activeFood.name}</h2>
              </div>
              <p className={styles.description}>{activeFood.description}</p>
              <div className={styles.meta}>
                <span>⏱️ {activeFood.prepTime} min</span>
                {activeFood.season ? <span>🌤️ {activeFood.season}</span> : null}
                <span>🛒 {activeFood.ingredients.length} items</span>
              </div>
              <div className={styles.ingredients}>
                {activeFood.ingredients.map((ingredient) => (
                  <div key={ingredient.name} className={styles.ingredient}>
                    <span>{ingredient.name}</span>
                    <span className={styles.quantity}>{ingredient.quantity}</span>
                  </div>
                ))}
              </div>
              <div className={styles.actions}>
                <button
                  type="button"
                  className={`${styles.actionButton} ${styles.reject}`}
                  onClick={() => handleDecision(false)}
                  aria-label="Skip meal"
                >
                  Skip
                </button>
                <button
                  type="button"
                  className={`${styles.actionButton} ${styles.accept}`}
                  onClick={() => handleDecision(true)}
                  aria-label="Add meal to list"
                >
                  Add
                </button>
              </div>
              <div
                style={{
                  position: "absolute",
                  top: "1.5rem",
                  right: "1.5rem",
                  padding: "0.45rem 1rem",
                  borderRadius: "999px",
                  background: `rgba(34, 197, 94, ${acceptHintOpacity * 0.8})`,
                  color: "white",
                  fontWeight: 600,
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                  opacity: acceptHintOpacity,
                  pointerEvents: "none"
                }}
              >
                Add
              </div>
              <div
                style={{
                  position: "absolute",
                  top: "1.5rem",
                  left: "1.5rem",
                  padding: "0.45rem 1rem",
                  borderRadius: "999px",
                  background: `rgba(239, 68, 68, ${rejectHintOpacity * 0.8})`,
                  color: "white",
                  fontWeight: 600,
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                  opacity: rejectHintOpacity,
                  pointerEvents: "none"
                }}
              >
                Skip
              </div>
            </div>
          ) : (
            <div className={styles.completeCard}>
              <h2>List locked in</h2>
              <p>
                You saved {acceptedMeals.length} meal idea
                {acceptedMeals.length === 1 ? "" : "s"}. Your grocery list is
                queued up and ready for the week.
              </p>
              <div className={styles.summaryList}>
                {completionSummary.length ? (
                  completionSummary.map((item) => (
                    <div key={item.name} className={styles.summaryItem}>
                      <span>{item.name}</span>
                      <span className={styles.quantity}>
                        {item.quantities.join(" + ")}
                      </span>
                    </div>
                  ))
                ) : (
                  <div className={styles.emptyState}>
                    You skipped everything. Swipe through again to build a list.
                  </div>
                )}
              </div>
              <button type="button" className={styles.resetButton} onClick={resetFlow}>
                Start Over
              </button>
            </div>
          )}
        </div>

        <aside className={styles.listPanel}>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
            <h3 className={styles.listTitle}>
              Grocery List
              <span className={styles.counterBadge}>{acceptedMeals.length}</span>
            </h3>
            <p style={{ margin: 0, color: "#64748b", fontSize: "0.95rem" }}>
              We organize the ingredients by store section as you swipe. Tap a card
              or button if you prefer clicks over swipes.
            </p>
          </div>
          {Object.entries(listByCategory).map(([category, info]) => {
            if (!info.ingredients.length) {
              return null;
            }

            return (
              <div key={category} className={styles.categoryGroup}>
                <div className={styles.categoryHeader}>
                  <span className={styles.categoryLabel}>
                    {categoryLabels[category as GroceryItem["category"]]}
                  </span>
                  <span style={{ color: categoryAccent[category as GroceryItem["category"]] }}>
                    {info.meals.length} meal{info.meals.length === 1 ? "" : "s"}
                  </span>
                </div>
                {info.ingredients.map((ingredient) => (
                  <div key={ingredient.name} className={styles.itemRow}>
                    <span>{ingredient.name}</span>
                    <span className={styles.quantity}>
                      {ingredient.quantities.join(" + ")}
                    </span>
                  </div>
                ))}
              </div>
            );
          })}

          {acceptedMeals.length === 0 ? (
            <div className={styles.emptyState}>
              Swipe right on meals to watch your list populate in real time.
            </div>
          ) : null}
        </aside>
      </section>
    </main>
  );
}
