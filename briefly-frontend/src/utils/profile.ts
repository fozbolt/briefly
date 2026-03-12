export function getUserInitials(name?: string | null, email?: string | null): string {
  const normalizedName = name?.trim() ?? '';
  if (normalizedName.length > 0) {
    const parts = normalizedName
      .split(/\s+/)
      .map((part) => part.trim())
      .filter(Boolean);

    if (parts.length === 1) {
      return parts[0].slice(0, 2).toUpperCase();
    }

    return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
  }

  const localPart = email?.split('@')[0]?.trim() ?? '';
  if (localPart.length > 0) {
    return localPart.slice(0, 2).toUpperCase();
  }

  return 'BR';
}
