const APP_NAME = 'Watchly';
const MAX_DESCRIPTION_LENGTH = 160;

export function pageHead(title?: string, description?: string) {
  const trimmedDescription = description?.trim();
  const meta: Array<{ title: string } | { name: string; content: string }> = [
    { title: title ? `${title} — ${APP_NAME}` : APP_NAME },
  ];

  if (trimmedDescription) {
    meta.push({
      name: 'description',
      content:
        trimmedDescription.length > MAX_DESCRIPTION_LENGTH
          ? `${trimmedDescription.slice(0, MAX_DESCRIPTION_LENGTH - 1).trimEnd()}…`
          : trimmedDescription,
    });
  }

  return { meta };
}
