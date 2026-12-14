<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { CardFormat, CardStyle } from '@/types/card'
import type { GitHubRepository } from '@/types/github'

interface RepoCardProps {
  repository?: GitHubRepository | null
  formato?: CardFormat
  estilo?: CardStyle
}

const props = withDefaults(defineProps<RepoCardProps>(), {
  repository: null,
  formato: 'horizontal',
  estilo: 'oscuro',
})

const LANGUAGE_COLORS: Record<string, string> = {
  TypeScript: '#3178c6',
  JavaScript: '#f1e05a',
  Vue: '#41b883',
  Python: '#3572a5',
  Rust: '#dea584',
  Go: '#00add8',
  Java: '#b07219',
  'C#': '#178600',
  'C++': '#f34b7d',
  C: '#555555',
  PHP: '#4f5d95',
  Ruby: '#701516',
  Swift: '#f05138',
  Kotlin: '#a97bff',
  Dart: '#00b4ab',
  HTML: '#e34c26',
  CSS: '#563d7c',
  SCSS: '#c6538c',
  Shell: '#89e051',
}

const DESCRIPTION_LIMITS: Record<CardFormat, number> = {
  horizontal: 170,
  cuadrado: 230,
  compacto: 150,
}

// Referencia expuesta al nodo raiz de la tarjeta para captura con SnapDOM
const cardRef = ref<HTMLElement | null>(null)
const hasAvatarError = ref(false)
const logoSrc = `${import.meta.env.BASE_URL}logo.png`

watch(
  () => props.repository?.owner.avatar_url,
  () => {
    hasAvatarError.value = false
  },
)

const numberFormatter = new Intl.NumberFormat('es-ES')

function formatCount(value: number): string {
  return numberFormatter.format(value)
}

function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) {
    return text
  }
  return `${text.slice(0, maxLength - 3).trimEnd()}...`
}

const ownerInitials = computed(() => {
  const login = props.repository?.owner.login ?? ''
  return login.slice(0, 2).toUpperCase() || 'GH'
})

const languageLabel = computed(() => {
  return props.repository?.language || 'No especificado'
})

const languageColor = computed(() => {
  const lang = props.repository?.language
  if (!lang) {
    return '#8b949e'
  }
  return LANGUAGE_COLORS[lang] ?? '#007bff'
})

const descriptionText = computed(() => {
  const raw = props.repository?.description?.trim()
  const baseText = raw || 'Este repositorio no tiene descripcion disponible.'
  return truncateText(baseText, DESCRIPTION_LIMITS[props.formato])
})

const styleClass = computed(() => {
  return `repo-card-style-${props.estilo}`
})

function handleAvatarError(): void {
  hasAvatarError.value = true
}

defineExpose({
  cardRef,
})
</script>

<template>
  <template v-if="repository">
    <article
      v-if="formato === 'compacto'"
      ref="cardRef"
      class="repo-card repo-card-compacto"
      :class="styleClass"
    >
      <div class="repo-compact-main">
        <header class="repo-compact-header">
          <div class="repo-titles">
            <h2 class="repo-name repo-compact-name">{{ repository.name }}</h2>
            <span class="repo-owner">{{ repository.owner.login }}</span>
          </div>

          <div class="repo-card-logo-wrap">
            <img :src="logoSrc" alt="RepoSnap" class="repo-card-logo" />
          </div>
        </header>

        <p class="repo-description">
          {{ descriptionText }}
        </p>
      </div>

      <div class="repo-compact-stats">
        <span class="repo-stat-label">
          <svg class="repo-icon" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
            <path
              fill="currentColor"
              d="M8 .25a.75.75 0 0 1 .673.418l1.882 3.815 4.21.612a.75.75 0 0 1 .416 1.279l-3.046 2.97.719 4.192a.75.75 0 0 1-1.088.791L8 12.347l-3.766 1.98a.75.75 0 0 1-1.088-.79l.72-4.194L.818 6.374a.75.75 0 0 1 .416-1.28l4.21-.611L7.327.668A.75.75 0 0 1 8 .25Z"
            />
          </svg>
          Estrellas
        </span>
        <strong class="repo-stat-value repo-stat-number">
          {{ formatCount(repository.stargazers_count) }}
        </strong>
      </div>
    </article>

    <article
      v-else-if="formato === 'cuadrado'"
      ref="cardRef"
      class="repo-card repo-card-cuadrado"
      :class="styleClass"
    >
      <div class="repo-square-topbar">
        <div class="repo-badges">
          <span v-if="repository.archived" class="repo-dark-badge">Archivado</span>
          <span v-if="repository.license?.spdx_id" class="repo-dark-badge">
            {{ repository.license.spdx_id }}
          </span>
        </div>

        <div class="repo-card-logo-wrap">
          <img :src="logoSrc" alt="RepoSnap" class="repo-card-logo" />
        </div>
      </div>

      <div class="repo-square-center">
        <div class="repo-avatar-box repo-avatar-box-lg">
          <img
            v-if="repository.owner.avatar_url && !hasAvatarError"
            :src="repository.owner.avatar_url"
            :alt="`Avatar de ${repository.owner.login}`"
            class="repo-avatar"
            width="72"
            height="72"
            crossorigin="anonymous"
            @error="handleAvatarError"
          />
          <span v-else class="repo-avatar-fallback" aria-hidden="true">
            {{ ownerInitials }}
          </span>
        </div>

        <div class="repo-titles repo-titles-centered">
          <h2 class="repo-name repo-square-name">{{ repository.name }}</h2>
          <span class="repo-owner">{{ repository.owner.login }}</span>
        </div>

        <p class="repo-description repo-square-description">
          {{ descriptionText }}
        </p>
      </div>

      <div class="repo-square-stats">
        <div class="repo-stat-cell repo-stat-cell-centered">
          <span class="repo-stat-label">
            <svg class="repo-icon" viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
              <path
                fill="currentColor"
                d="M8 .25a.75.75 0 0 1 .673.418l1.882 3.815 4.21.612a.75.75 0 0 1 .416 1.279l-3.046 2.97.719 4.192a.75.75 0 0 1-1.088.791L8 12.347l-3.766 1.98a.75.75 0 0 1-1.088-.79l.72-4.194L.818 6.374a.75.75 0 0 1 .416-1.28l4.21-.611L7.327.668A.75.75 0 0 1 8 .25Z"
              />
            </svg>
            Estrellas
          </span>
          <strong class="repo-stat-value repo-stat-number">
            {{ formatCount(repository.stargazers_count) }}
          </strong>
        </div>

        <div class="repo-stat-cell repo-stat-cell-centered">
          <span class="repo-stat-label">
            <svg class="repo-icon" viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
              <path
                fill="currentColor"
                d="M5 5.372v.878c0 .414.336.75.75.75h4.5a.75.75 0 0 0 .75-.75v-.878a2.25 2.25 0 1 1 1.5 0v.878a2.25 2.25 0 0 1-2.25 2.25h-1.5v2.128a2.251 2.251 0 1 1-1.5 0V8.5h-1.5A2.25 2.25 0 0 1 3.5 6.25v-.878a2.25 2.25 0 1 1 1.5 0ZM5 3.25a.75.75 0 1 0-1.5 0 .75.75 0 0 0 1.5 0Zm6.75.75a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5Zm-3 8.75a.75.75 0 1 0-1.5 0 .75.75 0 0 0 1.5 0Z"
              />
            </svg>
            Forks
          </span>
          <strong class="repo-stat-value repo-stat-number">
            {{ formatCount(repository.forks_count) }}
          </strong>
        </div>

        <div class="repo-stat-cell repo-stat-cell-centered">
          <span class="repo-stat-label">
            <svg class="repo-icon" viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
              <path
                fill="currentColor"
                d="M8 9.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z"
              />
              <path
                fill="currentColor"
                d="M8 0a8 8 0 1 1 0 16A8 8 0 0 1 8 0ZM1.5 8a6.5 6.5 0 1 0 13 0 6.5 6.5 0 0 0-13 0Z"
              />
            </svg>
            Issues
          </span>
          <strong class="repo-stat-value repo-stat-number">
            {{ formatCount(repository.open_issues_count) }}
          </strong>
        </div>

        <div class="repo-stat-cell repo-stat-cell-centered">
          <span class="repo-stat-label">
            <span
              class="repo-lang-swatch"
              :style="{ backgroundColor: languageColor }"
              aria-hidden="true"
            ></span>
            Lenguaje
          </span>
          <strong class="repo-stat-value repo-stat-language">{{ languageLabel }}</strong>
        </div>
      </div>
    </article>

    <article
      v-else
      ref="cardRef"
      class="repo-card repo-card-horizontal"
      :class="styleClass"
    >
      <div class="repo-horizontal-left">
        <header class="repo-card-header">
          <div class="repo-identity">
            <div class="repo-avatar-box">
              <img
                v-if="repository.owner.avatar_url && !hasAvatarError"
                :src="repository.owner.avatar_url"
                :alt="`Avatar de ${repository.owner.login}`"
                class="repo-avatar"
                width="64"
                height="64"
                crossorigin="anonymous"
                @error="handleAvatarError"
              />
              <span v-else class="repo-avatar-fallback" aria-hidden="true">
                {{ ownerInitials }}
              </span>
            </div>

            <div class="repo-titles">
              <h2 class="repo-name">{{ repository.name }}</h2>
              <span class="repo-owner">{{ repository.owner.login }}</span>
            </div>
          </div>

          <div class="repo-badges">
            <span v-if="repository.archived" class="repo-dark-badge">Archivado</span>
            <span v-if="repository.license?.spdx_id" class="repo-dark-badge">
              {{ repository.license.spdx_id }}
            </span>
          </div>
        </header>

        <div class="repo-card-body">
          <p class="repo-description">
            {{ descriptionText }}
          </p>
        </div>

        <footer class="repo-card-footer">
          <span class="repo-full-url">github.com/{{ repository.full_name }}</span>
          <span class="repo-branch">Rama: {{ repository.default_branch }}</span>
        </footer>
      </div>

      <div class="repo-horizontal-right">
        <div class="repo-brand-bar">
          <div class="repo-card-logo-wrap">
            <img :src="logoSrc" alt="RepoSnap" class="repo-card-logo" />
          </div>
        </div>

        <div class="repo-stats-grid">
          <div class="repo-stat-cell">
            <span class="repo-stat-label">
              <svg class="repo-icon" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M8 .25a.75.75 0 0 1 .673.418l1.882 3.815 4.21.612a.75.75 0 0 1 .416 1.279l-3.046 2.97.719 4.192a.75.75 0 0 1-1.088.791L8 12.347l-3.766 1.98a.75.75 0 0 1-1.088-.79l.72-4.194L.818 6.374a.75.75 0 0 1 .416-1.28l4.21-.611L7.327.668A.75.75 0 0 1 8 .25Z"
                />
              </svg>
              Estrellas
            </span>
            <strong class="repo-stat-value repo-stat-number">
              {{ formatCount(repository.stargazers_count) }}
            </strong>
          </div>

          <div class="repo-stat-cell">
            <span class="repo-stat-label">
              <svg class="repo-icon" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M5 5.372v.878c0 .414.336.75.75.75h4.5a.75.75 0 0 0 .75-.75v-.878a2.25 2.25 0 1 1 1.5 0v.878a2.25 2.25 0 0 1-2.25 2.25h-1.5v2.128a2.251 2.251 0 1 1-1.5 0V8.5h-1.5A2.25 2.25 0 0 1 3.5 6.25v-.878a2.25 2.25 0 1 1 1.5 0ZM5 3.25a.75.75 0 1 0-1.5 0 .75.75 0 0 0 1.5 0Zm6.75.75a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5Zm-3 8.75a.75.75 0 1 0-1.5 0 .75.75 0 0 0 1.5 0Z"
                />
              </svg>
              Forks
            </span>
            <strong class="repo-stat-value repo-stat-number">
              {{ formatCount(repository.forks_count) }}
            </strong>
          </div>

          <div class="repo-stat-cell">
            <span class="repo-stat-label">
              <svg class="repo-icon" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M8 9.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z"
                />
                <path
                  fill="currentColor"
                  d="M8 0a8 8 0 1 1 0 16A8 8 0 0 1 8 0ZM1.5 8a6.5 6.5 0 1 0 13 0 6.5 6.5 0 0 0-13 0Z"
                />
              </svg>
              Issues
            </span>
            <strong class="repo-stat-value repo-stat-number">
              {{ formatCount(repository.open_issues_count) }}
            </strong>
          </div>

          <div class="repo-stat-cell">
            <span class="repo-stat-label">
              <span
                class="repo-lang-swatch"
                :style="{ backgroundColor: languageColor }"
                aria-hidden="true"
              ></span>
              Lenguaje
            </span>
            <strong class="repo-stat-value repo-stat-language">{{ languageLabel }}</strong>
          </div>
        </div>
      </div>
    </article>
  </template>

  <section v-else class="repo-card-placeholder">
    <div class="repo-placeholder-body">
      <p class="repo-placeholder-title">Sin repositorio cargado</p>
      <p class="repo-placeholder-text">
        Busca un repositorio publico para generar la vista previa de su tarjeta.
      </p>
    </div>
  </section>
</template>

<style scoped>
.repo-card {
  --card-bg: #0d1117;
  --card-bg-secondary: #161b22;
  --card-border: #30363d;
  --card-title: #ffffff;
  --card-text: #8b949e;
  --card-muted: #8b949e;
  --card-accent: #007bff;
  --card-lang-text: #ffffff;
  --card-badge-bg: #161b22;
  --card-badge-border: #30363d;
  --card-badge-text: #8b949e;
  --card-logo-border: #30363d;

  width: 100%;
  margin: 0;
  background-color: var(--card-bg);
  border: 1px solid var(--card-border);
  border-radius: 0;
  box-shadow: none;
  background-image: none;
  font-family: var(--font-sans);
  color: var(--card-title);
}

/* Estilo Oscuro */
.repo-card-style-oscuro {
  --card-bg: #0d1117;
  --card-bg-secondary: #161b22;
  --card-border: #30363d;
  --card-title: #ffffff;
  --card-text: #8b949e;
  --card-muted: #8b949e;
  --card-accent: #007bff;
  --card-lang-text: #ffffff;
  --card-badge-bg: #161b22;
  --card-badge-border: #30363d;
  --card-badge-text: #8b949e;
  --card-logo-border: #30363d;
}

/* Estilo Formal */
.repo-card-style-formal {
  --card-bg: #ffffff;
  --card-bg-secondary: #f4f6f9;
  --card-border: #dee2e6;
  --card-title: #212529;
  --card-text: #495057;
  --card-muted: #6c757d;
  --card-accent: #007bff;
  --card-lang-text: #212529;
  --card-badge-bg: #f8f9fa;
  --card-badge-border: #dee2e6;
  --card-badge-text: #495057;
  --card-logo-border: #dee2e6;
}

/* Estilo Elegante */
.repo-card-style-elegante {
  --card-bg: #f8f5ef;
  --card-bg-secondary: #efebe2;
  --card-border: #d8d0c3;
  --card-title: #1c1917;
  --card-text: #57534e;
  --card-muted: #6e675f;
  --card-accent: #8f6732;
  --card-lang-text: #1c1917;
  --card-badge-bg: #efebe2;
  --card-badge-border: #d8d0c3;
  --card-badge-text: #57534e;
  --card-logo-border: #d8d0c3;
}

/* Estilo Futurista */
.repo-card-style-futurista {
  --card-bg: #050914;
  --card-bg-secondary: #0a1224;
  --card-border: #1b3556;
  --card-title: #f0f7ff;
  --card-text: #8ba7c7;
  --card-muted: #6c8db5;
  --card-accent: #00d4ff;
  --card-lang-text: #e2f1ff;
  --card-badge-bg: #0a1224;
  --card-badge-border: #00d4ff;
  --card-badge-text: #00d4ff;
  --card-logo-border: #1b3556;
}

.repo-card-style-futurista .repo-stat-label,
.repo-card-style-futurista .repo-stat-number,
.repo-card-style-futurista .repo-dark-badge {
  font-family: var(--font-mono);
}

.repo-card-style-futurista .repo-avatar-box {
  border-color: #00d4ff;
}

.repo-card-logo-wrap {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background-color: #ffffff;
  border: 1px solid var(--card-logo-border);
  padding: 2px 6px;
  border-radius: 0;
}

.repo-card-logo {
  height: 26px;
  width: auto;
  display: block;
  border-radius: 0;
}

.repo-dark-badge {
  display: inline-block;
  padding: 0.25rem 0.5rem;
  font-size: 11px;
  font-weight: 700;
  line-height: 1.1;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  background-color: var(--card-badge-bg);
  border: 1px solid var(--card-badge-border);
  color: var(--card-badge-text);
  border-radius: 0;
}

/* Formato Horizontal 1200x630 */
.repo-card-horizontal {
  display: grid;
  grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);
  aspect-ratio: 1200 / 630;
}

.repo-horizontal-left {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.repo-horizontal-left .repo-card-body {
  flex: 1 1 auto;
  display: flex;
  align-items: center;
}

.repo-horizontal-right {
  display: flex;
  flex-direction: column;
  min-width: 0;
  background-color: var(--card-bg-secondary);
  border-left: 1px solid var(--card-border);
}

.repo-brand-bar {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding: 1rem 1.25rem;
  border-bottom: 1px solid var(--card-border);
  background-color: var(--card-bg);
}

.repo-horizontal-right .repo-stats-grid {
  flex: 1 1 auto;
  border-top: 0;
  grid-template-rows: repeat(2, minmax(0, 1fr));
}

/* Formato Cuadrado 1080x1080 */
.repo-card-cuadrado {
  display: flex;
  flex-direction: column;
  max-width: 540px;
  margin: 0 auto;
  aspect-ratio: 1 / 1;
}

.repo-square-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  padding: 1.25rem 1.5rem 0;
}

.repo-square-center {
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 1.5rem 2rem;
}

.repo-avatar-box-lg {
  flex: 0 0 72px;
  width: 72px;
  height: 72px;
  margin-bottom: 1rem;
}

.repo-titles-centered {
  text-align: center;
}

.repo-square-name {
  font-size: 32px;
}

.repo-square-description {
  margin-top: 1.25rem;
  max-width: 440px;
}

.repo-square-stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  border-top: 1px solid var(--card-border);
  background-color: var(--card-bg-secondary);
}

.repo-stat-cell-centered {
  align-items: center;
  text-align: center;
  padding: 1.125rem 0.625rem;
  border-right: 1px solid var(--card-border);
}

.repo-stat-cell-centered:last-child {
  border-right: 0;
}

/* Formato Compacto Minimalista */
.repo-card-compacto {
  display: flex;
  flex-direction: column;
  max-width: 500px;
  margin: 0 auto;
}

.repo-compact-main {
  padding: 1.5rem;
  background-color: var(--card-bg);
}

.repo-compact-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-4);
  margin-bottom: 1rem;
}

.repo-compact-name {
  font-size: 26px;
}

.repo-compact-stats {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  padding: 1rem 1.5rem;
  border-top: 1px solid var(--card-border);
  background-color: var(--card-bg-secondary);
}

/* Estilos compartidos entre formatos */
.repo-card-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-4);
  padding: var(--space-6);
  border-bottom: 1px solid var(--card-border);
  background-color: var(--card-bg);
}

.repo-identity {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  min-width: 0;
}

.repo-avatar-box {
  flex: 0 0 64px;
  width: 64px;
  height: 64px;
  border: 1px solid var(--card-border);
  background-color: var(--card-bg-secondary);
  border-radius: 0;
  overflow: hidden;
}

.repo-avatar {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 0;
}

.repo-avatar-fallback {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: var(--card-bg-secondary);
  color: var(--card-title);
  font-size: var(--font-size-lg);
  font-weight: 700;
  border-radius: 0;
}

.repo-titles {
  min-width: 0;
}

.repo-name {
  margin: 0;
  font-size: 28px;
  font-weight: 800;
  line-height: 1.15;
  letter-spacing: -0.025em;
  color: var(--card-title);
  word-break: break-word;
}

.repo-owner {
  display: block;
  margin-top: 4px;
  font-size: 14px;
  font-weight: 500;
  line-height: 1.3;
  color: var(--card-muted);
  word-break: break-word;
}

.repo-badges {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  flex-shrink: 0;
  flex-wrap: wrap;
}

.repo-card-body {
  padding: var(--space-6);
  background-color: var(--card-bg);
}

.repo-description {
  margin: 0;
  font-size: 16px;
  line-height: 1.6;
  color: var(--card-text);
  word-break: break-word;
}

.repo-stats-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  border-top: 1px solid var(--card-border);
  background-color: var(--card-bg-secondary);
}

.repo-stat-cell {
  padding: 1.25rem;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 0.45rem;
}

.repo-stats-grid .repo-stat-cell:nth-child(odd) {
  border-right: 1px solid var(--card-border);
}

.repo-stats-grid .repo-stat-cell:nth-child(-n + 2) {
  border-bottom: 1px solid var(--card-border);
}

.repo-stat-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  line-height: 1.2;
  color: var(--card-muted);
}

.repo-icon {
  flex: 0 0 auto;
  color: var(--card-muted);
}

.repo-lang-swatch {
  display: inline-block;
  width: 10px;
  height: 10px;
  flex: 0 0 auto;
  border-radius: 0;
}

.repo-stat-value {
  font-size: 1.5rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  line-height: 1.2;
  color: var(--card-title);
  word-break: break-word;
}

.repo-stat-number {
  color: var(--card-accent);
  font-weight: 700;
}

.repo-stat-language {
  font-size: 1.0625rem;
  font-weight: 700;
  color: var(--card-lang-text);
}

.repo-card-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  padding: var(--space-4) var(--space-6);
  border-top: 1px solid var(--card-border);
  background-color: var(--card-bg-secondary);
  font-family: var(--font-mono);
  font-size: var(--font-size-xs);
  color: var(--card-muted);
}

.repo-full-url {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.repo-branch {
  flex: 0 0 auto;
}

.repo-card-placeholder {
  width: 100%;
  margin: 0;
  border: 1px solid #dee2e6;
  background-color: var(--color-bg-surface);
  border-radius: 0;
  box-shadow: none;
  background-image: none;
}

.repo-placeholder-body {
  padding: 2.5rem var(--space-6);
  text-align: center;
}

.repo-placeholder-title {
  margin-bottom: var(--space-1);
  font-size: var(--font-size-base);
  font-weight: 700;
  color: #212529;
}

.repo-placeholder-text {
  margin: 0;
  font-size: var(--font-size-sm);
  color: #6c757d;
}

@media (max-width: 680px) {
  .repo-card-horizontal,
  .repo-card-cuadrado {
    aspect-ratio: auto;
  }

  .repo-card-horizontal {
    grid-template-columns: minmax(0, 1fr);
  }

  .repo-horizontal-right {
    border-left: 0;
    border-top: 1px solid var(--card-border);
  }

  .repo-brand-bar {
    padding: 0.75rem var(--space-5);
  }

  .repo-square-stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .repo-square-stats .repo-stat-cell-centered:nth-child(2n) {
    border-right: 0;
  }

  .repo-square-stats .repo-stat-cell-centered:nth-child(-n + 2) {
    border-bottom: 1px solid var(--card-border);
  }

  .repo-card-header,
  .repo-card-body,
  .repo-card-footer,
  .repo-compact-main,
  .repo-compact-stats {
    padding-left: var(--space-5);
    padding-right: var(--space-5);
  }

  .repo-card-header {
    flex-direction: column;
  }

  .repo-stat-cell {
    padding: 1rem var(--space-5);
  }

  .repo-card-footer {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
