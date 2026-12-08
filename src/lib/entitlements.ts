import type { PackageKey } from "../../config/pricing";

export type Entitlements = {
  packageKey: PackageKey;
  fixLevels34: boolean;
  placementGuide: boolean;
  colourScheme: boolean;
  hindiPdf: boolean;
  comparePlans: boolean;
  oneFreeRescore: boolean;
  shoppingList: boolean;
  businessRules: boolean;
};

/**
 * Single place every feature check should go through — never scatter
 * `if (packageKey === "complete")` checks around the codebase.
 * Addon purchases (Phase 2+) should be unioned in here too, keyed the same way.
 */
export function getEntitlements(packageKey: PackageKey, addons: string[] = []): Entitlements {
  const isComplete = packageKey === "complete" || packageKey === "business";
  const isBusiness = packageKey === "business";

  return {
    packageKey,
    fixLevels34: isComplete || addons.includes("shoppingList"),
    placementGuide: isComplete || addons.includes("placementGuide"),
    colourScheme: isComplete || addons.includes("colourScheme"),
    hindiPdf: isComplete || addons.includes("hindiPdf"),
    comparePlans: isComplete || addons.includes("comparePlans"),
    oneFreeRescore: isComplete,
    shoppingList: isComplete,
    businessRules: isBusiness,
  };
}
