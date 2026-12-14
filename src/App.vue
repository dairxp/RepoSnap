<script setup lang="ts">
// Estructura base inicial de la aplicacion RepoSnap
</script>

<template>
  <div class="app-shell">
    <header class="app-navbar">
      <div class="app-brand">
        <span class="app-brand-mark" aria-hidden="true">RS</span>
        <span>RepoSnap</span>
      </div>
      <span class="badge badge-dark">Client-Side PNG</span>
    </header>

    <main class="app-main">
      <div class="app-container">
        <section class="card card-primary">
          <div class="card-header">
            <h1 class="card-title">Entorno base de RepoSnap</h1>
            <span class="badge badge-primary">AdminLTE</span>
          </div>
          <div class="card-body">
            <p>
              Estructura del proyecto y estilos globales inicializados con colores solidos y bordes rectos.
            </p>
            <div class="form-group">
              <label for="repo-preview-input" class="form-label">Repositorio de ejemplo</label>
              <div class="input-group">
                <span class="input-group-text">github.com/</span>
                <input
                  id="repo-preview-input"
                  type="text"
                  class="form-control"
                  placeholder="usuario/repositorio"
                  disabled
                />
                <button type="button" class="btn btn-primary" disabled>
                  Cargar repositorio
                </button>
              </div>
              <span class="form-hint">
                Los controles funcionales se conectaran en los siguientes pasos.
              </span>
            </div>
          </div>
        </section>
      </div>
    </main>
  </div>
</template>
