import { describe, expect, it } from "vitest";
import { mapWithConcurrency } from "../src/infrastructure/concurrency.js";

describe("mapWithConcurrency", () => {
  it("garde l'ordre et ne dépasse jamais la limite d'appels simultanés", async () => {
    let enCours = 0;
    let maximum = 0;
    const items = Array.from({ length: 20 }, (_, i) => i);

    const result = await mapWithConcurrency(items, 4, async (i) => {
      enCours++;
      maximum = Math.max(maximum, enCours);
      await new Promise((resolve) => setTimeout(resolve, 5 - (i % 5)));
      enCours--;
      return i * 2;
    });

    expect(result).toEqual(items.map((i) => i * 2));
    expect(maximum).toBe(4);
  });

  it("accepte une liste vide", async () => {
    expect(await mapWithConcurrency([], 4, async (x) => x)).toEqual([]);
  });
});
