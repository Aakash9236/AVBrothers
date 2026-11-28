import { customAlphabet } from 'nanoid';

const nanoid = customAlphabet('0123456789', 6);

export function generateOrderNumber(): string {
  const year = new Date().getFullYear();
  const month = String(new Date().getMonth() + 1).padStart(2, '0');
  const random = nanoid();
  return `AV-${year}${month}-${random}`;
}
