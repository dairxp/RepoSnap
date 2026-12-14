# RepoSnap - Generador de Tarjetas de Repositorios

**RepoSnap** es una aplicación web client-side diseñada para generar tarjetas de presentación visuales en formato PNG a partir de repositorios públicos de GitHub, listas para compartir en redes sociales y perfiles profesionales como LinkedIn, X, Instagram y Facebook.

Despliegue activo en GitHub Pages: `https://ajmaquera.github.io/RepoSnap/`

---

## Características Principales

- **Exportación PNG en alta resolución (DPR 2x):** Utiliza `@zumer/snapdom` para rasterizar directamente el nodo DOM de la tarjeta seleccionada en imágenes nítidas descargables con el nombre del repositorio.
- **Múltiples formatos de exportación:**
  - **Horizontal (1200x630):** Distribución dividida optimizada para feeds de LinkedIn y X.
  - **Cuadrado (1080x1080):** Diseño vertical centrado para Instagram y Facebook.
  - **Compacto:** Variante minimalista enfocada en nombre, descripción y estrellas.
- **Estilos visuales seleccionables:** Incluye cuatro temas sólidos (`Oscuro`, `Formal`, `Elegante` y `Futurista`) manteniendo la identidad visual de RepoSnap.
- **Diseño de interfaz estricto:** Estética plana inspirada en AdminLTE (`#f4f6f9`, paneles blancos con borde `#dee2e6` y acento `#007bff`), sin degradados, sin sombras y con `border-radius: 0` en todos los componentes.

---

## Arquitectura y Uso de la API de GitHub

La comunicación con GitHub está encapsulada en el composable `src/composables/useGitHubApi.ts`, diseñado bajo principios de eficiencia, tolerancia a fallos y respeto estricto por las cuotas de la plataforma:

- **Consumo de la API REST pública:** Consulta directamente el endpoint `https://api.github.com/repos/{owner}/{repo}` con cabecera `Accept: application/vnd.github+json`, previa validación y normalización de URLs completas, rutas SSH o formato abreviado `owner/repo`.
- **Sin OAuth ni servidor intermedio:** Opera exclusivamente sobre repositorios públicos desde el navegador del usuario, eliminando el almacenamiento de credenciales, tokens o infraestructura backend.
- **Control activo del Rate Limit y caché en `localStorage`:**
  - Extrae la cabecera `X-RateLimit-Remaining` de cada respuesta HTTP y expone el saldo restante de forma discreta en la interfaz.
  - Implementa una caché local en `localStorage` con expiración de **15 minutos** por repositorio consultado, evitando peticiones redundantes que consuman el límite no autenticado de **60 peticiones por hora**. Cuando una consulta se resuelve desde caché, conserva visible el último valor conocido del límite.
  - Gestiona concurrencia mediante `AbortController` para cancelar solicitudes previas en curso y presenta estados explícitos de carga y error (`404`, `403`, `429` o fallos de red).

---

## Stack Tecnológico

- **Vite:** Empaquetador y servidor de desarrollo configurado para subruta estática (`/RepoSnap/`).
- **Vue 3:** Composition API con `<script setup>` y reactividad tipada.
- **TypeScript:** Tipado estricto de modelos de repositorio, formatos, estilos y estados de red.
- **pnpm:** Gestor de paquetes rápido con lockfile determinista.
- **@zumer/snapdom:** Motor de captura DOM a imagen PNG en el navegador.

---

## Instalación y Desarrollo Local

Requisitos previos: Node.js 22+ y pnpm.

```bash
# Instalar dependencias
pnpm install

# Iniciar servidor de desarrollo
pnpm run dev

# Verificar tipos y compilar para producción
pnpm run build
```

---

## Despliegue

El proyecto cuenta con integración y entrega continua mediante GitHub Actions en `.github/workflows/deploy.yml`. Cada `push` a la rama `main` instala las dependencias con `pnpm`, compila la aplicación estática en `dist/` y publica el artefacto automáticamente en **GitHub Pages** usando las acciones oficiales `actions/configure-pages`, `actions/upload-pages-artifact` y `actions/deploy-pages`.
