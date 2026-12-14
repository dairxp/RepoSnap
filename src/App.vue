<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { snapdom } from '@zumer/snapdom'
import InputForm from '@/components/InputForm.vue'
import RepoCard from '@/components/RepoCard.vue'
import { useGitHubApi } from '@/composables/useGitHubApi'
import { CARD_FORMAT_OPTIONS, CARD_STYLE_OPTIONS } from '@/types/card'
import type { CardFormat, CardStyle } from '@/types/card'

const {
  repository,
  loading,
  error,
  rateLimitRemaining,
  fromCache,
  fetchRepository,
} = useGitHubApi()

const repoCardComponentRef = ref<InstanceType<typeof RepoCard> | null>(null)
const selectedFormat = ref<CardFormat>('horizontal')
const selectedStyle = ref<CardStyle>('oscuro')
const isExporting = ref(false)
const exportError = ref<string | null>(null)
const logoSrc = `${import.meta.env.BASE_URL}logo.png`

const selectedStyleOption = computed(() => {
  return (
    CARD_STYLE_OPTIONS.find((option) => option.value === selectedStyle.value) ??
    CARD_STYLE_OPTIONS[0]
  )
})

function sanitizeFilename(rawName: string): string {
  const cleaned = rawName.trim().replace(/[<>:"/\\|?*\x00-\x1f]/g, '-')
  return cleaned || 'reposnap-card'
}

async function waitForSingleImage(img: HTMLImageElement): Promise<void> {
  if (!img.complete) {
    await new Promise<void>((resolve) => {
      const done = (): void => {
        img.removeEventListener('load', done)
        img.removeEventListener('error', done)
        resolve()
      }
      img.addEventListener('load', done, { once: true })
      img.addEventListener('error', done, { once: true })
    })
  }

  if (img.naturalWidth > 0) {
    await img.decode().catch(() => undefined)
  }
}

async function waitForCardAssets(cardElement: HTMLElement): Promise<void> {
  const images = Array.from(cardElement.querySelectorAll('img'))
  await Promise.all(images.map((img) => waitForSingleImage(img)))

  if ('fonts' in document) {
    await document.fonts.ready
  }
}

async function handleSearch(repoUrl: string): Promise<void> {
  exportError.value = null
  await fetchRepository(repoUrl)
}

// Captura la tarjeta seleccionada con dpr 2 y fuerza la descarga como archivo PNG
async function downloadCardAsPng(): Promise<void> {
  if (!repository.value || isExporting.value) {
    return
  }

  exportError.value = null
  isExporting.value = true

  try {
    await nextTick()
    const cardElement = repoCardComponentRef.value?.cardRef
    if (!cardElement) {
      throw new Error('No se encontro el elemento de la tarjeta para capturar.')
    }

    await waitForCardAssets(cardElement)

    const backgroundColor = selectedStyleOption.value?.backgroundColor ?? '#0d1117'
    const pngImage = await snapdom.toPng(cardElement, {
      dpr: 2,
      backgroundColor,
    })

    const downloadLink = document.createElement('a')
    downloadLink.href = pngImage.src
    downloadLink.download = `${sanitizeFilename(repository.value.name)}.png`
    downloadLink.style.display = 'none'

    document.body.appendChild(downloadLink)
    try {
      downloadLink.click()
    } finally {
      document.body.removeChild(downloadLink)
    }
  } catch (err) {
    exportError.value =
      err instanceof Error
        ? err.message
        : 'No se pudo generar la imagen PNG de la tarjeta.'
  } finally {
    isExporting.value = false
  }
}
</script>

<template>
  <div class="app-shell">
    <header class="app-navbar">
      <div class="app-brand">
        <img :src="logoSrc" alt="RepoSnap Logo" class="logo-img" />
        <span>RepoSnap</span>
      </div>
    </header>

    <main class="app-main">
      <div class="app-container app-container-workspace">
        <InputForm
          :loading="loading"
          :error="error"
          :rate-limit-remaining="rateLimitRemaining"
          :from-cache="fromCache"
          @submit="handleSearch"
        />

        <div class="workspace-grid">
          <div class="workspace-card-area">
            <RepoCard
              ref="repoCardComponentRef"
              :repository="repository"
              :formato="selectedFormat"
              :estilo="selectedStyle"
            />
          </div>

          <aside class="workspace-actions" aria-label="Acciones de exportacion">
            <section class="card export-panel">
              <div class="card-header">
                <h2 class="card-title">Exportar tarjeta</h2>
              </div>
              <div class="card-body">
                <div class="form-group">
                  <label for="card-style-select" class="form-label">
                    Estilo visual
                  </label>
                  <select
                    id="card-style-select"
                    v-model="selectedStyle"
                    class="form-control form-select"
                    :disabled="isExporting"
                  >
                    <option
                      v-for="option in CARD_STYLE_OPTIONS"
                      :key="option.value"
                      :value="option.value"
                    >
                      {{ option.label }}
                    </option>
                  </select>
                </div>

                <div class="form-group">
                  <label for="card-format-select" class="form-label">
                    Formato de Tarjeta
                  </label>
                  <select
                    id="card-format-select"
                    v-model="selectedFormat"
                    class="form-control form-select"
                    :disabled="isExporting"
                  >
                    <option
                      v-for="option in CARD_FORMAT_OPTIONS"
                      :key="option.value"
                      :value="option.value"
                    >
                      {{ option.label }}
                    </option>
                  </select>
                </div>

                <button
                  type="button"
                  class="btn btn-primary btn-block"
                  :disabled="!repository || isExporting || loading"
                  @click="downloadCardAsPng"
                >
                  {{ isExporting ? 'Generando PNG...' : 'Descargar Imagen' }}
                </button>
                <div v-if="exportError" class="alert alert-danger export-alert" role="alert">
                  {{ exportError }}
                </div>
              </div>
            </section>
          </aside>
        </div>
      </div>
    </main>
  </div>
</template>

<style scoped>
.logo-img {
  height: 32px;
  width: auto;
  display: block;
  border-radius: 0;
}

.app-container-workspace {
  max-width: 1080px;
}

.workspace-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 280px;
  gap: var(--space-6);
  align-items: start;
}

.workspace-card-area {
  min-width: 0;
}

.export-panel {
  margin-bottom: 0;
}

.export-alert {
  margin-top: var(--space-3);
  margin-bottom: 0;
}

@media (max-width: 900px) {
  .workspace-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
