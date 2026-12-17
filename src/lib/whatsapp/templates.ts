/**
 * Helpers de placeholders del BODY de una plantilla (posicional {{1}} / NAMED
 * {{nombre}}). Mirror ligero del util del API (src/shared/whatsapp/templates.ts).
 */

/** Tokens únicos en orden de primera aparición ('1', '2', o nombres). */
export function bodyPlaceholders(bodyText: string | null): string[] {
  if (!bodyText) return []
  const seen = new Set<string>()
  const order: string[] = []
  for (const match of bodyText.matchAll(/\{\{\s*([^}]+?)\s*\}\}/g)) {
    const token = match[1]
    if (!seen.has(token)) {
      seen.add(token)
      order.push(token)
    }
  }
  return order
}

/** Sustituye por TOKEN ({{1}} = valor para '1': tanto posicional como NAMED). */
export function substituteByToken(
  bodyText: string | null,
  valuesByToken: Record<string, string>
): string {
  if (bodyText == null) return ''
  return bodyText.replace(/\{\{\s*([^}]+?)\s*\}\}/g, (_m, token: string) => valuesByToken[token] ?? `{{${token}}}`)
}
