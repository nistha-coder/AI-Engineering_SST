import { tool } from "@langchain/core/tools";
import { z } from "zod";
import * as catalogue from "./catalogue.js";

const make = (name, description, schema, run) =>
  tool(
    async (input) => {
      console.log(`[tool] ${name} ${JSON.stringify(input)}`);
      return JSON.stringify(run(input));
    },
    { name, description, schema },
  );

const productName = z.string().trim().min(1).max(100).describe("Product name, for example MacBook Air");

export const searchProductTool = make(
  "search_product",
  "Look up ONE product in our store by name: price, RAM and stock.",
  z.object({ productName }),
  (input) => catalogue.searchProduct(input.productName),
);

export const filterProductsTool = make(
  "filter_products",
  "List our store's products in a category, optionally limited by maximum price (inclusive) and minimum RAM. Includes out-of-stock items.",
  z.object({
    category: z.string().trim().min(1).describe("laptop or accessories"),
    maxPrice: z.number().nonnegative().optional().describe("Maximum price in INR, inclusive"),
    minRamGB: z.number().positive().optional().describe("Minimum RAM in GB, for example 16"),
  }),
  catalogue.filterProducts,
);

export const checkStockTool = make(
  "check_stock",
  "Check whether ONE product is currently available in our store.",
  z.object({ productName }),
  (input) => catalogue.checkStock(input.productName),
);

export const calculateBundleTool = make(
  "calculate_bundle",
  "Calculate the exact combined price of selected store products, check stock and optionally check a budget.",
  z.object({
    items: z
      .array(z.object({ productName, quantity: z.number().int().min(1).max(20).describe("How many") }))
      .min(1)
      .max(20),
    budget: z.number().nonnegative().optional().describe("Budget in INR"),
  }),
  (input) => catalogue.calculateBundle(input.items, input.budget),
);

export const storeTools = [searchProductTool, filterProductsTool, checkStockTool, calculateBundleTool];
