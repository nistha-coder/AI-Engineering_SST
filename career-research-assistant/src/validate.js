const MAX_TEXT = 100;
const MAX_SKILLS = 50;

const isText = (value) =>
  typeof value === "string" && value.trim().length > 0 && value.length <= MAX_TEXT;

// Returns { error } for bad input, or { profile } with cleaned values.
export function validateProfile(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Request body must be a JSON object" };
  }

  for (const field of ["targetRole", "experienceLevel", "location"]) {
    if (!isText(body[field])) {
      return { error: `${field} is required and must be a non-empty string (max ${MAX_TEXT} characters)` };
    }
  }

  const { currentSkills, weeksAvailable = 4 } = body;

  if (!Array.isArray(currentSkills) || currentSkills.length > MAX_SKILLS || !currentSkills.every(isText)) {
    return { error: `currentSkills must be an array of non-empty strings (max ${MAX_SKILLS}); use [] if you have none` };
  }

  if (!Number.isInteger(weeksAvailable) || weeksAvailable < 1 || weeksAvailable > 24) {
    return { error: "weeksAvailable must be a whole number from 1 to 24" };
  }

  return {
    profile: {
      targetRole: body.targetRole.trim(),
      currentSkills: currentSkills.map((skill) => skill.trim()),
      experienceLevel: body.experienceLevel.trim(),
      location: body.location.trim(),
      weeksAvailable,
    },
  };
}
