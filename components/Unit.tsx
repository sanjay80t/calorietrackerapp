"use client";

import { createContext, useContext } from "react";
import { formatEnergy, type EnergyUnit } from "@/lib/units";

export const UnitContext = createContext<EnergyUnit>("kcal");

/** The chosen energy unit and a formatter for kcal values. */
export function useEnergy() {
  const unit = useContext(UnitContext);
  return { unit, format: (kcal: number) => formatEnergy(kcal, unit) };
}
