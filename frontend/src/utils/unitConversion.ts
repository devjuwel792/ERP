import type { SelectOption } from '../components/ui/SearchableSelect';

export interface UnitLike {
  id: string;
  name: string;
  symbol?: string;
  baseUnitId?: string | null;
  conversionFactor?: number;
  conversionOperator?: string;
}

/**
 * Walks `baseUnitId` up to the root base unit id, guarding against cycles.
 */
export function getRootBaseUnitId(units: UnitLike[], unitId?: string | null): string | null {
  if (!unitId) return null;
  const byId = new Map(units.map((u) => [u.id, u]));
  const visited = new Set<string>();
  let curr = byId.get(unitId);
  if (!curr) return unitId;

  while (curr?.baseUnitId && !visited.has(curr.id)) {
    visited.add(curr.id);
    const parent = byId.get(curr.baseUnitId);
    if (!parent) break;
    curr = parent;
  }
  return curr?.id ?? unitId;
}

/**
 * Returns only units that belong to the same conversion family (share the same root base unit)
 * as the product's base unit (`productUnitId`).
 */
export function getCompatibleUnits<T extends UnitLike>(
  units: T[],
  productUnitId?: string | null,
  currentUnitId?: string | null
): T[] {
  if (!productUnitId) return units;
  const targetRoot = getRootBaseUnitId(units, productUnitId);
  if (!targetRoot) return units;

  const compatible = units.filter((u) => getRootBaseUnitId(units, u.id) === targetRoot);
  if (compatible.length === 0) {
    const fallback = units.find((u) => u.id === productUnitId);
    return fallback ? [fallback] : units;
  }

  if (currentUnitId && !compatible.some((u) => u.id === currentUnitId)) {
    const current = units.find((u) => u.id === currentUnitId);
    if (current) return [...compatible, current];
  }
  return compatible;
}

/**
 * Maps compatible units into `SelectOption[]` with conversion relationship sublabels.
 */
export function getCompatibleUnitOptions(
  units: UnitLike[],
  productUnitId?: string | null,
  currentUnitId?: string | null
): SelectOption[] {
  const byId = new Map(units.map((u) => [u.id, u]));
  const compatible = getCompatibleUnits(units, productUnitId, currentUnitId);

  return compatible.map((u) => {
    const baseUnit = u.baseUnitId ? byId.get(u.baseUnitId) : undefined;
    let sublabel = u.symbol || undefined;
    if (baseUnit && u.conversionFactor) {
      const op = u.conversionOperator === '/' ? '/' : '*';
      const factorText = op === '/' ? `1/${u.conversionFactor}` : `${u.conversionFactor}`;
      sublabel = `${u.symbol || u.name} • 1 ${u.symbol || u.name} = ${factorText} ${baseUnit.symbol || baseUnit.name}`;
    } else if (u.id === productUnitId) {
      sublabel = u.symbol ? `${u.symbol} • Base` : 'Base';
    }
    return {
      value: u.id,
      label: u.name,
      sublabel,
    };
  });
}
