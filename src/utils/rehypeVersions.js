const NUMBER = /(\d+(?:\.\d+)+)/;

/** Marks 4.0.1 and the like, which the text font sets too tightly to read */
export function rehypeVersions() {
  return function visit(parent) {
    parent.children = parent.children.flatMap(node => {
      if (node.type === "element" && !["code", "pre"].includes(node.tagName))
        visit(node);
      if (node.type !== "text" || !NUMBER.test(node.value)) return [node];
      return node.value.split(NUMBER).map((value, i) => {
        const text = { type: "text", value };
        return i % 2
          ? {
              type: "element",
              tagName: "span",
              properties: { className: ["version"] },
              children: [text],
            }
          : text;
      });
    });
  };
}
