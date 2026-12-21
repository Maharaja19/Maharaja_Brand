import { AppError } from '../middleware/errorHandler';

export type MeasurementUnit = 'g' | 'kg' | 'ml' | 'l' | 'pcs';

export interface PackagingOptionConfig {
  size: string;
  weightValue: number;
  unit: MeasurementUnit;
  price?: { amount: number; currency: 'INR' };
  isActive: boolean;
}

export interface PacketSelection {
  size: string;
  packetCount: number;
}

export interface NormalizedPacketLine {
  size: string;
  weightValue: number;
  unit: MeasurementUnit;
  baseWeightPerPacket: number;
  packetCount: number;
  totalBaseWeight: number;
  unitPrice?: { amount: number; currency: 'INR' };
}

export interface PackagingValidationResult {
  requestedTotalValue: number;
  requestedUnit: MeasurementUnit;
  baseUnit: 'g' | 'ml' | 'pcs';
  totalBaseQuantity: number;
  totalPacketCount: number;
  stockUnit: MeasurementUnit;
  /** Exact quantity to deduct from inventory in the product's configured stockUnit (never packet count for weight/volume products). */
  stockQuantityToConsume: number;
  breakdown: NormalizedPacketLine[];
}

function getBaseUnitFamily(unit: MeasurementUnit): 'g' | 'ml' | 'pcs' {
  if (unit === 'g' || unit === 'kg') return 'g';
  if (unit === 'ml' || unit === 'l') return 'ml';
  return 'pcs';
}

export function toBaseQuantity(value: number, unit: MeasurementUnit): number {
  if (!Number.isFinite(value) || value <= 0) {
    throw new AppError(400, 'INVALID_QUANTITY', 'Quantity must be a positive number');
  }
  if (unit === 'kg' || unit === 'l') {
    return Math.round(value * 1000);
  }
  return Math.round(value);
}

export function fromBaseQuantity(baseValue: number, targetUnit: MeasurementUnit): number {
  if (targetUnit === 'kg' || targetUnit === 'l') {
    return baseValue / 1000;
  }
  return baseValue;
}

/**
 * Validates that a requested total weight/volume (with single or mixed packet sizes)
 * exactly matches the sum of configured packet weights and returns the exact inventory
 * consumption in the product's stockUnit (never packet count for weight/volume items).
 */
export function validatePackagingBreakdown(params: {
  requestedTotalValue: number;
  requestedUnit: MeasurementUnit;
  stockUnit: MeasurementUnit;
  allowedOptions: PackagingOptionConfig[];
  breakdown: PacketSelection[];
}): PackagingValidationResult {
  const { requestedTotalValue, requestedUnit, stockUnit, allowedOptions, breakdown } = params;

  if (!Array.isArray(breakdown) || breakdown.length === 0) {
    throw new AppError(400, 'INVALID_PACKAGING', 'At least one packaging option must be selected');
  }

  const expectedFamily = getBaseUnitFamily(requestedUnit);
  const stockFamily = getBaseUnitFamily(stockUnit);
  if (expectedFamily !== stockFamily) {
    throw new AppError(
      400,
      'UNIT_MISMATCH',
      `Requested unit (${requestedUnit}) is incompatible with product stock unit (${stockUnit})`
    );
  }

  const requestedBase = toBaseQuantity(requestedTotalValue, requestedUnit);
  const optionMap = new Map<string, PackagingOptionConfig>();
  for (const opt of allowedOptions) {
    if (opt.isActive) {
      optionMap.set(opt.size.trim().toLowerCase(), opt);
    }
  }

  let sumBase = 0;
  let totalPacketCount = 0;
  const normalizedBreakdown: NormalizedPacketLine[] = [];

  for (const sel of breakdown) {
    if (!Number.isInteger(sel.packetCount) || sel.packetCount <= 0) {
      throw new AppError(
        400,
        'INVALID_PACKET_COUNT',
        `Packet count for "${sel.size}" must be a positive integer`
      );
    }

    const opt = optionMap.get(sel.size.trim().toLowerCase());
    if (!opt) {
      throw new AppError(
        400,
        'INVALID_PACK_SIZE',
        `Packaging option "${sel.size}" is not configured or inactive for this product`
      );
    }

    if (getBaseUnitFamily(opt.unit) !== expectedFamily) {
      throw new AppError(
        400,
        'UNIT_MISMATCH',
        `Packaging option "${opt.size}" (${opt.unit}) is incompatible with requested unit (${requestedUnit})`
      );
    }

    const baseWeightPerPacket = toBaseQuantity(opt.weightValue, opt.unit);
    const totalBaseWeight = baseWeightPerPacket * sel.packetCount;

    sumBase += totalBaseWeight;
    totalPacketCount += sel.packetCount;

    normalizedBreakdown.push({
      size: opt.size,
      weightValue: opt.weightValue,
      unit: opt.unit,
      baseWeightPerPacket,
      packetCount: sel.packetCount,
      totalBaseWeight,
      ...(opt.price && { unitPrice: opt.price }),
    });
  }

  if (sumBase !== requestedBase) {
    throw new AppError(
      400,
      'PACKAGING_TOTAL_MISMATCH',
      `Selected packet weights (${sumBase}${expectedFamily}) do not equal requested total (${requestedBase}${expectedFamily})`,
      {
        expectedBaseQuantity: requestedBase,
        actualBaseQuantity: sumBase,
        baseUnit: expectedFamily,
      }
    );
  }

  return {
    requestedTotalValue,
    requestedUnit,
    baseUnit: expectedFamily,
    totalBaseQuantity: requestedBase,
    totalPacketCount,
    stockUnit,
    stockQuantityToConsume: fromBaseQuantity(requestedBase, stockUnit),
    breakdown: normalizedBreakdown,
  };
}
