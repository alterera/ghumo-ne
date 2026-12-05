import { Transform } from 'class-transformer';

/** Parses "true"/"false" query strings. Boolean("false") would be true. */
export const ToBoolean = () =>
  Transform(({ value }: { value: unknown }) => {
    if (value === true || value === 'true' || value === '1') return true;
    if (value === false || value === 'false' || value === '0') return false;
    return value;
  });
