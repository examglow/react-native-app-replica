import { describe, expect, it } from "vitest";
import { scoreSearchMatch } from "../lib/fuzzy-search";

describe("scoreSearchMatch", () => {
  it("prioritizes exact matches over partial and typo matches", () => {
    const exact = scoreSearchMatch("anime", [{ text: "anime", weight: 1 }]);
    const prefix = scoreSearchMatch("anime", [{ text: "anime_edits", weight: 1 }]);
    const typo = scoreSearchMatch("anme", [{ text: "anime", weight: 1 }]);
    expect(exact).toBeGreaterThan(prefix);
    expect(prefix).toBeGreaterThan(typo);
    expect(typo).toBeGreaterThan(0);
  });

  it("matches transposed and single-character typos in handles and captions", () => {
    expect(
      scoreSearchMatch("zenithozne", [{ text: "zenithzone18", weight: 1.15 }]),
    ).toBeGreaterThan(0);
    expect(
      scoreSearchMatch("one peice lufy", [{ text: "One Piece Luffy fight edit", weight: 1.1 }]),
    ).toBeGreaterThan(0);
    expect(
      scoreSearchMatch("@shikari", [{ text: "SHIKARI", weight: 1.1 }]),
    ).toBeGreaterThan(0);
  });

  it("rejects unrelated words for precision", () => {
    expect(scoreSearchMatch("cooking", [{ text: "anime", weight: 1 }])).toBe(0);
    expect(scoreSearchMatch("xz", [{ text: "zenithzone", weight: 1 }])).toBe(0);
  });
});
