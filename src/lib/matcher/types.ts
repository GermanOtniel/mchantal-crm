export type MatcherCategory = { id: string; label: string; aliases: string[] }

export type MatcherDictionary = {
  id: string
  slug: string
  name: string
  categories: MatcherCategory[]
  isSystem: boolean
}