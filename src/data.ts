import federal from "../data/federal-2026.json" with { type: "json" };
import type { FederalData } from "./types.ts";
export const federalData = federal as FederalData;
