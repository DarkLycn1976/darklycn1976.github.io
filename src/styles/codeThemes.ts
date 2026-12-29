import type { ShikiConfig } from "astro";

type CodeTheme = Exclude<ShikiConfig["theme"], string | undefined>;

interface Palette {
  background: string;
  text: string;
  quiet: string;
  comment: string;
  accent: string;
  added: string;
  removed: string;
}

/** Code in the site's own greys, with the eye glow for strings and values */
const codeTheme = (type: "dark" | "light", c: Palette): CodeTheme => {
  const rule = (scope: string[], foreground: string, fontStyle?: string) => ({
    scope,
    settings: { foreground, ...(fontStyle && { fontStyle }) },
  });
  return {
    name: `wolf-${type}`,
    type,
    colors: { "editor.background": c.background, "editor.foreground": c.text },
    settings: [
      { settings: { background: c.background, foreground: c.text } },
      rule(["comment", "punctuation.definition.comment"], c.comment, "italic"),
      rule(
        [
          "keyword",
          "storage",
          "punctuation",
          "meta.brace",
          "variable.language",
        ],
        c.quiet
      ),
      rule(["entity.name.function", "support.function"], c.text, "bold"),
      rule(["string", "constant", "punctuation.definition.string"], c.accent),
      rule(["markup.inserted", "punctuation.definition.inserted"], c.added),
      rule(["markup.deleted", "punctuation.definition.deleted"], c.removed),
    ],
  };
};

export const wolfDark = codeTheme("dark", {
  background: "#121212",
  text: "#d4d5d4",
  quiet: "#a0a1a0",
  comment: "#7f807f",
  accent: "#eaefb8",
  added: "#a9cf9a",
  removed: "#f0a19b",
});

export const wolfLight = codeTheme("light", {
  background: "#f8f8f7",
  text: "#181818",
  quiet: "#5a5a59",
  comment: "#6c6c6b",
  accent: "#51571a",
  added: "#2c6b22",
  removed: "#a8262f",
});
