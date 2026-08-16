export type MatcherCategory = { id: string; label: string; aliases: string[] }

export type MatcherDictionary = {
  id: string
  slug: string
  name: string
  categories: MatcherCategory[]
  isSystem: boolean
}

export type PoolSelector =
  | { kind: 'coverage'; attribute: string; value: string }
  | { kind: 'executive_ids'; ids: string[] }
  | { kind: 'all_active' }

export type AssignmentStrategy = 'round_robin' | 'least_busy' | 'random'

export type AssignmentDirective =
  | { mode: 'executive'; executiveId: string }
  | { mode: 'pool'; selector: PoolSelector; strategy: AssignmentStrategy }
  | { mode: 'manual' }