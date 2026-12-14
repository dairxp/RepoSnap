import { computed, ref } from 'vue'
import type {
  CachedGitHubRepo,
  FetchRepositoryOptions,
  GitHubRepoLicense,
  GitHubRepoOwner,
  GitHubRepository,
  GitHubRequestStatus,
  ParsedGitHubRepo,
} from '@/types/github'

const GITHUB_API_BASE = 'https://api.github.com/repos'
const CACHE_KEY_PREFIX = 'reposnap:gh-repo:'
const RATE_LIMIT_STORAGE_KEY = 'reposnap:gh-rate-limit'
const CACHE_TTL_MS = 15 * 60 * 1000

const OWNER_PATTERN = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/
const REPO_PATTERN = /^[a-zA-Z0-9._-]+$/
const SSH_GITHUB_PATTERN = /^git@(?:www\.)?github\.com:([^/]+)\/([^/#?]+?)(?:\.git)?(?:[/?#].*)?$/i
const SCHEME_PREFIX_PATTERN = /^[a-zA-Z][a-zA-Z0-9+.-]*:/

interface RawGitHubLicense {
  key?: unknown
  name?: unknown
  spdx_id?: unknown
}

interface RawGitHubOwner {
  login?: unknown
  avatar_url?: unknown
  html_url?: unknown
  type?: unknown
}

interface RawGitHubRepository {
  id?: unknown
  name?: unknown
  full_name?: unknown
  html_url?: unknown
  description?: unknown
  homepage?: unknown
  language?: unknown
  topics?: unknown
  stargazers_count?: unknown
  forks_count?: unknown
  open_issues_count?: unknown
  watchers_count?: unknown
  subscribers_count?: unknown
  license?: RawGitHubLicense | null
  default_branch?: unknown
  archived?: unknown
  fork?: unknown
  created_at?: unknown
  updated_at?: unknown
  pushed_at?: unknown
  owner?: RawGitHubOwner
}

function buildUrlToParse(trimmedInput: string): URL {
  if (/^https?:\/\//i.test(trimmedInput)) {
    return new URL(trimmedInput)
  }

  if (trimmedInput.startsWith('//')) {
    return new URL(`https:${trimmedInput}`)
  }

  if (SCHEME_PREFIX_PATTERN.test(trimmedInput)) {
    throw new Error('La URL debe usar protocolo HTTP o HTTPS de GitHub.')
  }

  const normalizedPath = trimmedInput.replace(/^\/+/, '')
  const firstSegment = normalizedPath.split('/')[0] ?? ''

  if (firstSegment.includes('.')) {
    return new URL(`https://${normalizedPath}`)
  }

  return new URL(`https://github.com/${normalizedPath}`)
}

// Limpia una URL o ruta abreviada de GitHub y extrae owner y repo
export function parseGitHubRepoUrl(rawInput: string): ParsedGitHubRepo {
  const trimmed = rawInput.trim()
  if (!trimmed) {
    throw new Error('Ingresa una URL o ruta de repositorio de GitHub.')
  }

  let rawOwner = ''
  let rawRepo = ''

  if (trimmed.toLowerCase().startsWith('git@')) {
    const sshMatch = trimmed.match(SSH_GITHUB_PATTERN)
    if (!sshMatch || !sshMatch[1] || !sshMatch[2]) {
      throw new Error('La ruta SSH debe pertenecer a github.com (owner/repo).')
    }
    rawOwner = sshMatch[1]
    rawRepo = sshMatch[2]
  } else {
    let parsedUrl: URL
    try {
      parsedUrl = buildUrlToParse(trimmed)
    } catch (err) {
      if (err instanceof Error && err.message.includes('HTTP o HTTPS')) {
        throw err
      }
      throw new Error('El formato de la URL del repositorio no es valido.')
    }

    const hostname = parsedUrl.hostname.toLowerCase()
    if (hostname !== 'github.com' && hostname !== 'www.github.com') {
      throw new Error('Solo se admiten repositorios alojados en github.com.')
    }

    const segments = parsedUrl.pathname
      .split('/')
      .map((segment) => segment.trim())
      .filter(Boolean)

    if (segments.length < 2 || !segments[0] || !segments[1]) {
      throw new Error('La URL debe incluir el propietario y el nombre del repositorio (owner/repo).')
    }

    rawOwner = decodeURIComponent(segments[0])
    rawRepo = decodeURIComponent(segments[1])
  }

  const owner = rawOwner.trim()
  const repo = rawRepo.trim().replace(/\.git$/i, '')

  if (!OWNER_PATTERN.test(owner)) {
    throw new Error('El nombre del propietario en GitHub no es valido.')
  }

  if (!repo || repo === '.' || repo === '..' || !REPO_PATTERN.test(repo)) {
    throw new Error('El nombre del repositorio en GitHub no es valido.')
  }

  return {
    owner,
    repo,
    fullName: `${owner}/${repo}`,
  }
}

function getStorage(): Storage | null {
  if (typeof window === 'undefined') {
    return null
  }
  try {
    return window.localStorage
  } catch {
    return null
  }
}

function getCacheKey(owner: string, repo: string): string {
  return `${CACHE_KEY_PREFIX}${owner.toLowerCase()}/${repo.toLowerCase()}`
}

function pruneExpiredCache(storage: Storage): void {
  const now = Date.now()
  const keysToDelete: string[] = []

  for (let index = 0; index < storage.length; index += 1) {
    const key = storage.key(index)
    if (!key || !key.startsWith(CACHE_KEY_PREFIX)) {
      continue
    }

    try {
      const raw = storage.getItem(key)
      if (!raw) {
        keysToDelete.push(key)
        continue
      }
      const parsed = JSON.parse(raw) as Partial<CachedGitHubRepo>
      if (typeof parsed.cachedAt !== 'number' || now - parsed.cachedAt >= CACHE_TTL_MS) {
        keysToDelete.push(key)
      }
    } catch {
      keysToDelete.push(key)
    }
  }

  for (const key of keysToDelete) {
    storage.removeItem(key)
  }
}

function readFromCache(owner: string, repo: string): GitHubRepository | null {
  const storage = getStorage()
  if (!storage) {
    return null
  }

  const key = getCacheKey(owner, repo)

  try {
    const raw = storage.getItem(key)
    if (!raw) {
      return null
    }

    const parsed = JSON.parse(raw) as Partial<CachedGitHubRepo>
    if (typeof parsed.cachedAt !== 'number' || !parsed.data || typeof parsed.data.full_name !== 'string') {
      storage.removeItem(key)
      return null
    }

    const isExpired = Date.now() - parsed.cachedAt >= CACHE_TTL_MS
    if (isExpired) {
      storage.removeItem(key)
      return null
    }

    return parsed.data
  } catch {
    try {
      storage.removeItem(key)
    } catch {
      // Ignora fallos de acceso al almacenamiento
    }
    return null
  }
}

function writeToCache(owner: string, repo: string, data: GitHubRepository): void {
  const storage = getStorage()
  if (!storage) {
    return
  }

  const key = getCacheKey(owner, repo)
  const payload: CachedGitHubRepo = {
    data,
    cachedAt: Date.now(),
  }
  const serialized = JSON.stringify(payload)

  try {
    storage.setItem(key, serialized)
  } catch {
    try {
      pruneExpiredCache(storage)
      storage.setItem(key, serialized)
    } catch {
      // Si el almacenamiento sigue lleno se omite la escritura sin interrumpir la app
    }
  }
}

export function clearGitHubRepoCache(): void {
  const storage = getStorage()
  if (!storage) {
    return
  }

  const keysToDelete: string[] = []
  for (let index = 0; index < storage.length; index += 1) {
    const key = storage.key(index)
    if (key && key.startsWith(CACHE_KEY_PREFIX)) {
      keysToDelete.push(key)
    }
  }

  for (const key of keysToDelete) {
    storage.removeItem(key)
  }
}

function extractRateLimitRemaining(headers: Headers): number | null {
  const headerValue = headers.get('X-RateLimit-Remaining')
  if (headerValue === null) {
    return null
  }
  const parsed = Number.parseInt(headerValue, 10)
  if (!Number.isFinite(parsed) || parsed < 0) {
    return null
  }
  return parsed
}

function readStoredRateLimit(): number | null {
  const storage = getStorage()
  if (!storage) {
    return null
  }
  try {
    const raw = storage.getItem(RATE_LIMIT_STORAGE_KEY)
    if (raw === null) {
      return null
    }
    const parsed = Number.parseInt(raw, 10)
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : null
  } catch {
    return null
  }
}

function writeStoredRateLimit(remaining: number): void {
  const storage = getStorage()
  if (!storage) {
    return
  }
  try {
    storage.setItem(RATE_LIMIT_STORAGE_KEY, String(remaining))
  } catch {
    // Ignora fallos de escritura al guardar el ultimo limite conocido
  }
}

function normalizeLicense(rawLicense: RawGitHubLicense | null | undefined): GitHubRepoLicense | null {
  if (!rawLicense || typeof rawLicense !== 'object') {
    return null
  }
  return {
    key: typeof rawLicense.key === 'string' ? rawLicense.key : '',
    name: typeof rawLicense.name === 'string' ? rawLicense.name : '',
    spdx_id: typeof rawLicense.spdx_id === 'string' ? rawLicense.spdx_id : null,
  }
}

function normalizeOwner(rawOwner: RawGitHubOwner | undefined): GitHubRepoOwner {
  return {
    login: typeof rawOwner?.login === 'string' ? rawOwner.login : '',
    avatar_url: typeof rawOwner?.avatar_url === 'string' ? rawOwner.avatar_url : '',
    html_url: typeof rawOwner?.html_url === 'string' ? rawOwner.html_url : '',
    type: typeof rawOwner?.type === 'string' ? rawOwner.type : 'User',
  }
}

function normalizeRepository(raw: RawGitHubRepository): GitHubRepository {
  const topics = Array.isArray(raw.topics)
    ? raw.topics.filter((topic): topic is string => typeof topic === 'string')
    : []

  return {
    id: typeof raw.id === 'number' ? raw.id : 0,
    name: typeof raw.name === 'string' ? raw.name : '',
    full_name: typeof raw.full_name === 'string' ? raw.full_name : '',
    html_url: typeof raw.html_url === 'string' ? raw.html_url : '',
    description: typeof raw.description === 'string' ? raw.description : null,
    homepage: typeof raw.homepage === 'string' && raw.homepage.trim() ? raw.homepage : null,
    language: typeof raw.language === 'string' ? raw.language : null,
    topics,
    stargazers_count: typeof raw.stargazers_count === 'number' ? raw.stargazers_count : 0,
    forks_count: typeof raw.forks_count === 'number' ? raw.forks_count : 0,
    open_issues_count: typeof raw.open_issues_count === 'number' ? raw.open_issues_count : 0,
    watchers_count: typeof raw.watchers_count === 'number' ? raw.watchers_count : 0,
    subscribers_count: typeof raw.subscribers_count === 'number' ? raw.subscribers_count : 0,
    license: normalizeLicense(raw.license),
    default_branch: typeof raw.default_branch === 'string' ? raw.default_branch : 'main',
    archived: Boolean(raw.archived),
    fork: Boolean(raw.fork),
    created_at: typeof raw.created_at === 'string' ? raw.created_at : '',
    updated_at: typeof raw.updated_at === 'string' ? raw.updated_at : '',
    pushed_at: typeof raw.pushed_at === 'string' ? raw.pushed_at : '',
    owner: normalizeOwner(raw.owner),
  }
}

function isAbortError(err: unknown): boolean {
  return (err instanceof DOMException || err instanceof Error) && err.name === 'AbortError'
}

function buildApiErrorMessage(statusCode: number, remaining: number | null): string {
  if (statusCode === 404) {
    return 'No se encontro el repositorio o es privado.'
  }
  if (statusCode === 429 || (statusCode === 403 && remaining === 0)) {
    return 'Se alcanzo el limite de peticiones de la API de GitHub. Intenta mas tarde.'
  }
  if (statusCode === 403) {
    return 'Acceso denegado por la API de GitHub.'
  }
  return `Error al consultar la API de GitHub (codigo ${statusCode}).`
}

// Composable para consultar repositorios publicos de GitHub con cache local y control de limite
export function useGitHubApi() {
  const repositoryState = ref<GitHubRepository | null>(null)
  const loadingState = ref(false)
  const errorState = ref<string | null>(null)
  const statusState = ref<GitHubRequestStatus>('idle')
  const rateLimitRemainingState = ref<number | null>(readStoredRateLimit())
  const fromCacheState = ref(false)

  let activeController: AbortController | null = null

  const repository = computed(() => repositoryState.value)
  const loading = computed(() => loadingState.value)
  const error = computed(() => errorState.value)
  const status = computed(() => statusState.value)
  const rateLimitRemaining = computed(() => rateLimitRemainingState.value)
  const fromCache = computed(() => fromCacheState.value)
  const isSuccess = computed(
    () => statusState.value === 'success' && repositoryState.value !== null,
  )

  function cancelPendingRequest(): void {
    if (activeController) {
      activeController.abort()
      activeController = null
    }
  }

  function reset(): void {
    cancelPendingRequest()
    repositoryState.value = null
    loadingState.value = false
    errorState.value = null
    statusState.value = 'idle'
    fromCacheState.value = false
  }

  async function fetchRepository(
    repoUrl: string,
    options: FetchRepositoryOptions = {},
  ): Promise<GitHubRepository | null> {
    const { forceRefresh = false } = options

    cancelPendingRequest()
    errorState.value = null
    fromCacheState.value = false

    let parsed: ParsedGitHubRepo
    try {
      parsed = parseGitHubRepoUrl(repoUrl)
    } catch (err) {
      repositoryState.value = null
      loadingState.value = false
      statusState.value = 'error'
      errorState.value = err instanceof Error ? err.message : 'URL de repositorio invalida.'
      return null
    }

    if (!forceRefresh) {
      const cached = readFromCache(parsed.owner, parsed.repo)
      if (cached) {
        repositoryState.value = cached
        loadingState.value = false
        errorState.value = null
        statusState.value = 'success'
        fromCacheState.value = true
        return cached
      }
    }

    const controller = new AbortController()
    activeController = controller

    loadingState.value = true
    statusState.value = 'loading'

    const endpoint = `${GITHUB_API_BASE}/${encodeURIComponent(parsed.owner)}/${encodeURIComponent(parsed.repo)}`

    try {
      const response = await fetch(endpoint, {
        method: 'GET',
        headers: {
          Accept: 'application/vnd.github+json',
        },
        signal: controller.signal,
      })

      if (activeController !== controller) {
        return null
      }

      const remaining = extractRateLimitRemaining(response.headers)
      if (remaining !== null) {
        rateLimitRemainingState.value = remaining
        writeStoredRateLimit(remaining)
      }

      if (!response.ok) {
        throw new Error(buildApiErrorMessage(response.status, remaining))
      }

      const rawData = (await response.json()) as RawGitHubRepository
      if (activeController !== controller) {
        return null
      }

      const normalized = normalizeRepository(rawData)
      writeToCache(parsed.owner, parsed.repo, normalized)

      repositoryState.value = normalized
      errorState.value = null
      statusState.value = 'success'
      fromCacheState.value = false
      return normalized
    } catch (err) {
      if (isAbortError(err)) {
        return null
      }

      if (activeController !== controller) {
        return null
      }

      repositoryState.value = null
      statusState.value = 'error'
      fromCacheState.value = false

      if (err instanceof TypeError) {
        errorState.value = 'No se pudo conectar con la API de GitHub. Verifica tu conexion.'
      } else {
        errorState.value =
          err instanceof Error ? err.message : 'Ocurrio un error inesperado al consultar GitHub.'
      }
      return null
    } finally {
      if (activeController === controller) {
        loadingState.value = false
        activeController = null
      }
    }
  }

  return {
    repository,
    loading,
    error,
    status,
    isSuccess,
    rateLimitRemaining,
    fromCache,
    fetchRepository,
    reset,
    clearCache: clearGitHubRepoCache,
  }
}
