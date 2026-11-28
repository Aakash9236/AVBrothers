import { Injectable } from '@nestjs/common';

export interface GstLineBreakdown {
  taxablePaise: number;
  cgstPaise: number;
  sgstPaise: number;
  igstPaise: number;
  totalTaxPaise: number;
  gstRatePercent: number;
}

export interface GstRatePolicy {
  lowValueGstPercent?: number;
  highValueGstPercent?: number;
  gstThresholdPaise?: number;
}

@Injectable()
export class GstTaxService {
  private readonly ORIGIN_STATE = 'Maharashtra';

  /**
   * Indian Apparel GST rules (tax-inclusive pricing):
   * - Effective unit price <= threshold (default ₹1,000): lowValueGstPercent (default 5%)
   * - Effective unit price > threshold: highValueGstPercent (default 12%)
   * Intra-state (Maharashtra -> Maharashtra): CGST + SGST (50/50 split)
   * Inter-state: IGST (100%)
   */
  calculateInclusiveGst(
    lineTotalPaise: number,
    quantity: number,
    destinationState: string,
    policy?: GstRatePolicy,
  ): GstLineBreakdown {
    const threshold = policy?.gstThresholdPaise ?? 100000;
    const lowRate = policy?.lowValueGstPercent ?? 5;
    const highRate = policy?.highValueGstPercent ?? 12;

    const effectiveUnit = quantity > 0 ? lineTotalPaise / quantity : lineTotalPaise;
    const gstRatePercent = effectiveUnit <= threshold ? lowRate : highRate;

    const taxablePaise = Math.round((lineTotalPaise * 100) / (100 + gstRatePercent));
    const totalTaxPaise = lineTotalPaise - taxablePaise;

    const isIntraState =
      destinationState.trim().toLowerCase() === this.ORIGIN_STATE.toLowerCase();

    if (isIntraState) {
      const cgstPaise = Math.floor(totalTaxPaise / 2);
      const sgstPaise = totalTaxPaise - cgstPaise;
      return { taxablePaise, cgstPaise, sgstPaise, igstPaise: 0, totalTaxPaise, gstRatePercent };
    }

    return { taxablePaise, cgstPaise: 0, sgstPaise: 0, igstPaise: totalTaxPaise, totalTaxPaise, gstRatePercent };
  }
}
