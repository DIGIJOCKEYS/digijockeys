import { useEffect, useMemo } from 'react';

/** Preview URLs for picked files, released when the files change or the component closes (no memory leak). */
export function useObjectUrls(files: readonly (File | null | undefined)[]) {
  const urls = useMemo(() => files.map((file) => (file ? URL.createObjectURL(file) : null)), [files]);
  useEffect(() => () => urls.forEach((url) => url && URL.revokeObjectURL(url)), [urls]);
  return urls;
}
