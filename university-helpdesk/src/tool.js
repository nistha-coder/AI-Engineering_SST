import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { universityInformation } from "./data.js";

// Plain JavaScript lookup: ignores case and extra spaces.
export function lookupUniversityInformation(topic) {
  const wanted = topic.trim().toLowerCase();
  const match = universityInformation.find((entry) => entry.topic === wanted);

  return match
    ? { found: true, topic: match.topic, information: match.information }
    : { found: false, topic: wanted, message: "No university information is available for this topic." };
}

export const universityTool = tool(
  async ({ topic }) => {
    const result = lookupUniversityInformation(topic);
    console.log(`[tool] get_university_information topic="${topic}" found=${result.found}`);
    return JSON.stringify(result);
  },
  {
    name: "get_university_information",
    description:
      "Look up official university policy or deadline information for ONE topic. Call it once per topic when a question covers several.",
    schema: z.object({
      topic: z
        .string()
        .describe(`One of: ${universityInformation.map((e) => e.topic).join(", ")}. For anything else, pass a short topic name.`),
    }),
  },
);
