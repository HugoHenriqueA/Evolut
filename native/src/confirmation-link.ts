export function getConfirmationLink(value: string, origin: string): string | null {
  try {
    const url = new URL(value);
    if (url.origin !== origin || url.pathname !== "/confirmar-email" || url.username || url.password) {
      return null;
    }
    return origin + url.pathname + url.search;
  } catch {
    return null;
  }
}
