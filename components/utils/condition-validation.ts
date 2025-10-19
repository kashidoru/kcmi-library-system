/**
 * Condition validation utilities for strict hierarchy enforcement
 * Prevents condition improvements according to business rules
 */

export type BookCondition = "EXCELLENT" | "GOOD" | "FAIR" | "POOR" | "DAMAGED";

/**
 * Get valid condition options based on current condition
 * Returns only conditions that are allowed according to strict hierarchy rules
 */
export function getValidConditionOptions(currentCondition: BookCondition): BookCondition[] {
  switch (currentCondition) {
    case "EXCELLENT":
      // EXCELLENT can go to any condition (can deteriorate to any level)
      return ["EXCELLENT", "GOOD", "FAIR", "POOR", "DAMAGED"];
    
    case "GOOD":
      // GOOD can only go to FAIR, POOR, DAMAGED (cannot improve to EXCELLENT)
      return ["GOOD", "FAIR", "POOR", "DAMAGED"];
    
    case "FAIR":
      // FAIR can only go to POOR, DAMAGED (cannot improve to GOOD or EXCELLENT)
      return ["FAIR", "POOR", "DAMAGED"];
    
    case "POOR":
      // POOR can only go to DAMAGED (cannot improve to FAIR, GOOD, or EXCELLENT)
      return ["POOR", "DAMAGED"];
    
    case "DAMAGED":
      // DAMAGED can only stay DAMAGED (cannot improve at all - book is permanently damaged)
      return ["DAMAGED"];
    
    default:
      return ["EXCELLENT", "GOOD", "FAIR", "POOR", "DAMAGED"];
  }
}

/**
 * Check if a condition change is valid according to strict hierarchy rules
 */
export function isValidConditionChange(
  currentCondition: BookCondition,
  newCondition: BookCondition
): boolean {
  const validOptions = getValidConditionOptions(currentCondition);
  return validOptions.includes(newCondition);
}

/**
 * Get a user-friendly error message explaining why a condition change is invalid
 */
export function getConditionChangeErrorMessage(
  currentCondition: BookCondition,
  newCondition: BookCondition
): string {
  if (isValidConditionChange(currentCondition, newCondition)) {
    return "";
  }

  const conditionNames = {
    EXCELLENT: "Excellent",
    GOOD: "Good", 
    FAIR: "Fair",
    POOR: "Poor",
    DAMAGED: "Damaged"
  };

  const currentName = conditionNames[currentCondition];
  const newName = conditionNames[newCondition];

  return `Cannot change condition from ${currentName} to ${newName}. Books cannot improve in condition - only deteriorate or stay the same. Valid options for ${currentName} are: ${getValidConditionOptions(currentCondition).map(c => conditionNames[c]).join(", ")}.`;
}

/**
 * Get condition display info with emoji and description
 */
export function getConditionDisplayInfo(condition: BookCondition) {
  const conditionInfo = {
    EXCELLENT: { emoji: "🟢", label: "Excellent", description: "Perfect condition" },
    GOOD: { emoji: "🟡", label: "Good", description: "Good condition with minor wear" },
    FAIR: { emoji: "🟠", label: "Fair", description: "Fair condition with noticeable wear" },
    POOR: { emoji: "🔴", label: "Poor", description: "Poor condition with significant wear" },
    DAMAGED: { emoji: "⚫", label: "Damaged", description: "Damaged condition - cannot improve" }
  };

  return conditionInfo[condition];
}

/**
 * Check if a condition represents an improvement over another
 */
export function isConditionImprovement(
  fromCondition: BookCondition,
  toCondition: BookCondition
): boolean {
  const hierarchy = { EXCELLENT: 5, GOOD: 4, FAIR: 3, POOR: 2, DAMAGED: 1 };
  return hierarchy[toCondition] > hierarchy[fromCondition];
}

/**
 * Check if a condition represents deterioration from another
 */
export function isConditionDeterioration(
  fromCondition: BookCondition,
  toCondition: BookCondition
): boolean {
  const hierarchy = { EXCELLENT: 5, GOOD: 4, FAIR: 3, POOR: 2, DAMAGED: 1 };
  return hierarchy[toCondition] < hierarchy[fromCondition];
}
