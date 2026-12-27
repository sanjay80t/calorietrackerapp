export type EnergyUnit = "kcal" | "kJ";

const KJ_PER_KCAL = 4.184;

/** Energy is always stored in kcal; these convert only for display and input. */
export const fromKcal = (kcal: number, unit: EnergyUnit) => (unit === "kJ" ? kcal * KJ_PER_KCAL : kcal);
export const toKcal = (value: number, unit: EnergyUnit) => (unit === "kJ" ? value / KJ_PER_KCAL : value);
export const formatEnergy = (kcal: number, unit: EnergyUnit) =>
  Math.round(fromKcal(kcal, unit)).toLocaleString("en-US");
