import { GstTaxService } from './gst-tax.service';

describe('GstTaxService', () => {
  const service = new GstTaxService();

  it('applies 5% CGST+SGST for intra-state apparel <= ₹1,000', () => {
    const res = service.calculateInclusiveGst(100000, 1, 'Maharashtra');
    expect(res.gstRatePercent).toBe(5);
    expect(res.igstPaise).toBe(0);
    expect(res.cgstPaise + res.sgstPaise).toBe(res.totalTaxPaise);
    expect(res.taxablePaise + res.totalTaxPaise).toBe(100000);
  });

  it('applies 12% IGST for inter-state apparel > ₹1,000', () => {
    const res = service.calculateInclusiveGst(299900, 1, 'Karnataka');
    expect(res.gstRatePercent).toBe(12);
    expect(res.cgstPaise).toBe(0);
    expect(res.sgstPaise).toBe(0);
    expect(res.igstPaise).toBe(res.totalTaxPaise);
    expect(res.taxablePaise + res.igstPaise).toBe(299900);
  });
});

