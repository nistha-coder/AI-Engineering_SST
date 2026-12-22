// Store business rules in plain JavaScript. No AI here.
import { products } from "./data.js";

const normalise = (text) => text.trim().toLowerCase().replace(/\s+/g, " ");
const CATEGORY_ALIASES = { laptops: "laptop", accessory: "accessories" };

// "16GB" -> 16. Products without a RAM field give null.
export const ramInGB = (product) => {
  const match = /^(\d+)\s*GB$/i.exec(product.ram ?? "");
  return match ? Number(match[1]) : null;
};

const describe = (product) => ({ ...product, currency: "INR", inStock: product.stock > 0 });

// Exact name first, then every typed word must appear in the product name.
function findMatches(productName) {
  const wanted = normalise(productName);
  if (!wanted) return [];
  const exact = products.filter((p) => normalise(p.name) === wanted);
  if (exact.length) return exact;
  const words = wanted.split(" ");
  return products.filter((p) => {
    const nameWords = normalise(p.name).split(" ");
    return words.every((word) => nameWords.includes(word));
  });
}

export function searchProduct(productName) {
  const matches = findMatches(productName);
  if (matches.length === 1) return { found: true, product: describe(matches[0]) };

  return {
    found: false,
    message: matches.length ? "Several products match. Ask which one is meant." : "This product is not in the store catalogue.",
    candidates: (matches.length ? matches : products).map((p) => p.name),
  };
}

export function filterProducts({ category, maxPrice, minRamGB }) {
  const name = normalise(category);
  const wanted = CATEGORY_ALIASES[name] ?? name;

  const matches = products
    .filter((p) => p.category === wanted)
    .filter((p) => maxPrice === undefined || p.price <= maxPrice)
    .filter((p) => minRamGB === undefined || (ramInGB(p) !== null && ramInGB(p) >= minRamGB))
    .sort((a, b) => a.price - b.price)
    .map(describe);

  return {
    category: wanted,
    count: matches.length,
    products: matches,
    availableCategories: [...new Set(products.map((p) => p.category))],
  };
}

export function checkStock(productName) {
  const result = searchProduct(productName);
  if (!result.found) return result;
  const { name, stock, inStock } = result.product;
  return { found: true, name, stock, inStock, status: inStock ? "In stock" : "Out of stock" };
}

export function calculateBundle(items, budget) {
  const quantities = new Map();

  for (const { productName, quantity } of items) {
    const result = searchProduct(productName);
    if (!result.found) return { ok: false, productName, ...result };
    const { id } = result.product;
    quantities.set(id, (quantities.get(id) ?? 0) + quantity);
  }

  const lines = [...quantities].map(([id, quantity]) => {
    const product = products.find((p) => p.id === id);
    return {
      name: product.name,
      unitPrice: product.price,
      quantity,
      lineTotal: product.price * quantity,
      enoughStock: product.stock >= quantity,
    };
  });

  const total = lines.reduce((sum, line) => sum + line.lineTotal, 0);
  const bundle = { ok: true, currency: "INR", lines, total, allAvailable: lines.every((line) => line.enoughStock) };

  if (budget !== undefined) {
    bundle.budget = budget;
    bundle.withinBudget = total <= budget;
    bundle.remaining = Math.max(budget - total, 0);
    bundle.overBudgetBy = Math.max(total - budget, 0);
  }

  return bundle;
}
