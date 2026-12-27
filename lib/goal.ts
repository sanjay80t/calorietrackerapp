export type GoalStatus = "under" | "near" | "over";

/** Green below 85% of the goal, yellow up to the goal, red beyond it. */
export function goalStatus(eaten: number, goal: number): GoalStatus {
  if (eaten > goal) return "over";
  return eaten >= goal * 0.85 ? "near" : "under";
}

export const formatKcal = (value: number) => Math.round(value).toLocaleString("en-US");
