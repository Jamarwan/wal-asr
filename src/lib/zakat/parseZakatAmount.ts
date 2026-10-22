export type ZakatInputLanguage = 'fr' | 'en' | 'ar';

const GROUPED_INTEGER_PATTERN = /^\d{1,3}(?:[.,^]\d{3})*$/;

function normalizeDigits(value: string): string {
  return value
    .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))
    .replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
    .replace(/٫/g, '~')
    .replace(/٬/g, '^');
}

function normalizeInteger(value: string): string | null {
  if (!value) return '0';
  if (!/^\d+(?:[.,^]\d+)*$/.test(value)) return null;

  if (/[.,^]/.test(value) && !GROUPED_INTEGER_PATTERN.test(value)) {
    return null;
  }

  return value.replace(/[.,^]/g, '');
}

export function parseZakatAmount(value: string, language: ZakatInputLanguage): number | null {
  const normalized = normalizeDigits(value.trim()).replace(/[\s'’]/g, '^');
  if (!normalized) return 0;

  if (!/^[\d.,^~]+$/.test(normalized) || (normalized.match(/~/g) ?? []).length > 1) {
    return null;
  }

  let decimalIndex = normalized.indexOf('~');

  if (decimalIndex >= 0) {
    if (/[.,]/.test(normalized.slice(decimalIndex + 1))) return null;
  } else {
    const dotIndex = normalized.lastIndexOf('.');
    const commaIndex = normalized.lastIndexOf(',');
    const punctuationCount = (normalized.match(/[.,]/g) ?? []).length;

    if (dotIndex >= 0 && commaIndex >= 0) {
      decimalIndex = Math.max(dotIndex, commaIndex);
      if (!/^\d*$/.test(normalized.slice(decimalIndex + 1))) return null;
    } else if (punctuationCount === 1) {
      const separatorIndex = Math.max(dotIndex, commaIndex);
      const separator = normalized[separatorIndex] as '.' | ',';
      const fractionPart = normalized.slice(separatorIndex + 1);
      const localeDecimal = language === 'fr' ? ',' : '.';
      const isUnambiguousGrouping =
        separator !== localeDecimal &&
        fractionPart.length === 3 &&
        GROUPED_INTEGER_PATTERN.test(normalized);

      if (!isUnambiguousGrouping) {
        decimalIndex = separatorIndex;
      }
    } else if (punctuationCount > 1) {
      if (!GROUPED_INTEGER_PATTERN.test(normalized)) return null;
    }
  }

  const integerPart = decimalIndex >= 0 ? normalized.slice(0, decimalIndex) : normalized;
  const fractionPart =
    decimalIndex >= 0
      ? normalized.slice(decimalIndex + 1)
      : '';
  const integerDigits = normalizeInteger(integerPart);

  if (integerDigits == null || !/^\d*$/.test(fractionPart)) return null;

  const parsed = Number(`${integerDigits}${fractionPart ? `.${fractionPart}` : ''}`);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > Number.MAX_SAFE_INTEGER) {
    return null;
  }

  return parsed;
}
