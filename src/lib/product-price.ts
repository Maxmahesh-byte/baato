/** Selling price is the supplier cost plus 20 percent, rounded to the nearest rupee. */
export function sellingPaisaFromCost(costPaisa: number): number {
  return Math.round((costPaisa / 100) * 1.2) * 100;
}

export function costPaisaFromSelling(pricePaisa: number): number {
  return Math.round(pricePaisa / 1.2);
}

export function rupeesToPaisa(rupees: number): number {
  return Math.round(rupees * 100);
}
