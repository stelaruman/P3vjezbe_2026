export function getStudentImageUri(slika?: string | null): string | null {
  if (!slika) return null;
  if (slika.startsWith('data:image/')) return slika;
  return `data:image/png;base64,${slika}`;
}
