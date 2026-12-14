export interface GitHubRepoOwner {
  login: string
  avatar_url: string
  html_url: string
  type: string
}

export interface GitHubRepoLicense {
  key: string
  name: string
  spdx_id: string | null
}

export interface GitHubRepository {
  id: number
  name: string
  full_name: string
  html_url: string
  description: string | null
  homepage: string | null
  language: string | null
  topics: string[]
  stargazers_count: number
  forks_count: number
  open_issues_count: number
  watchers_count: number
  subscribers_count: number
  license: GitHubRepoLicense | null
  default_branch: string
  archived: boolean
  fork: boolean
  created_at: string
  updated_at: string
  pushed_at: string
  owner: GitHubRepoOwner
}

export interface ParsedGitHubRepo {
  owner: string
  repo: string
  fullName: string
}

export interface CachedGitHubRepo {
  data: GitHubRepository
  cachedAt: number
}

export type GitHubRequestStatus = 'idle' | 'loading' | 'success' | 'error'

export interface FetchRepositoryOptions {
  forceRefresh?: boolean
}
