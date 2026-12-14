<script setup lang="ts">
import { computed, ref, watch } from "vue";

interface InputFormProps {
    loading?: boolean;
    error?: string | null;
    rateLimitRemaining?: number | null;
    fromCache?: boolean;
    initialUrl?: string;
}

const props = withDefaults(defineProps<InputFormProps>(), {
    loading: false,
    error: null,
    rateLimitRemaining: null,
    fromCache: false,
    initialUrl: "",
});

const emit = defineEmits<{
    submit: [repoUrl: string];
}>();

const repoUrl = ref(props.initialUrl);

watch(
    () => props.initialUrl,
    (nextValue) => {
        repoUrl.value = nextValue;
    },
);

const rateLimitBadgeClass = computed(() => {
    if (props.rateLimitRemaining === 0) {
        return "rate-badge-danger";
    }
    if (props.rateLimitRemaining !== null && props.rateLimitRemaining <= 10) {
        return "rate-badge-warning";
    }
    return "rate-badge-neutral";
});

const rateLimitText = computed(() => {
    if (props.rateLimitRemaining === null) {
        return "API: --";
    }
    return `API: ${props.rateLimitRemaining}`;
});

function handleSubmit(): void {
    if (props.loading) {
        return;
    }
    emit("submit", repoUrl.value.trim());
}
</script>

<template>
    <section class="card input-form-card">
        <div class="card-header input-form-header">
            <h2 class="card-title">Buscar repositorio de GitHub</h2>
            <div class="input-form-meta">
                <span
                    v-if="fromCache"
                    class="subtle-pill"
                    title="Respuesta cargada desde cache local"
                    >Cache</span
                >
                <span
                    class="subtle-pill"
                    :class="rateLimitBadgeClass"
                    title="Peticiones restantes a la API de GitHub"
                >
                    {{ rateLimitText }}
                </span>
            </div>
        </div>

        <div class="card-body">
            <form @submit.prevent="handleSubmit" novalidate>
                <div class="form-group">
                    <label for="reposnap-url-input" class="form-label">
                        URL o ruta del repositorio
                    </label>
                    <div class="input-group">
                        <span class="input-group-text">GitHub</span>
                        <input
                            id="reposnap-url-input"
                            v-model="repoUrl"
                            type="text"
                            class="form-control"
                            :class="{ 'is-invalid': Boolean(error) }"
                            placeholder="https://github.com/user/repo"
                            :disabled="loading"
                            :aria-invalid="Boolean(error)"
                            aria-describedby="reposnap-url-hint"
                            autocomplete="off"
                            spellcheck="false"
                        />
                        <button
                            type="submit"
                            class="btn btn-primary"
                            :disabled="loading"
                        >
                            {{ loading ? "Buscando..." : "Buscar" }}
                        </button>
                    </div>
                    <span id="reposnap-url-hint" class="form-hint">
                        Acepta URL de GitHub o formato usuario/repo.
                    </span>
                </div>

                <div
                    v-if="error"
                    class="alert alert-danger input-form-alert"
                    role="alert"
                >
                    {{ error }}
                </div>
            </form>
        </div>
    </section>
</template>

<style scoped>
.input-form-card {
    margin-bottom: var(--space-6);
}

.input-form-header {
    flex-wrap: wrap;
}

.input-form-meta {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    flex-wrap: wrap;
}

.subtle-pill {
    display: inline-block;
    padding: 0.25rem 0.5rem;
    font-size: 11px;
    font-weight: 500;
    line-height: 1.2;
    border-radius: var(--radius-none);
    box-shadow: var(--shadow-none);
    background-image: none;
    background-color: var(--color-bg-muted);
    color: var(--color-text-muted);
    border: var(--border-width) solid var(--color-border);
}

.rate-badge-neutral {
    background-color: var(--color-bg-muted);
    color: var(--color-text-muted);
    border-color: var(--color-border);
}

.rate-badge-warning {
    background-color: #fff8e6;
    color: #856404;
    border-color: #ffe69c;
}

.rate-badge-danger {
    background-color: #fff5f5;
    color: var(--color-danger);
    border-color: #f5c2c7;
}

.input-form-alert {
    margin-top: var(--space-3);
    margin-bottom: 0;
}

@media (max-width: 640px) {
    .input-group {
        flex-direction: column;
    }

    .input-group > .input-group-text:first-child {
        border-right: var(--border-width) solid var(--color-border-strong);
        border-bottom: 0;
    }

    .input-group > .form-control {
        width: 100%;
    }

    .input-group > .btn:last-child {
        border-left: var(--border-width) solid var(--color-primary);
        border-top: 0;
        width: 100%;
    }
}
</style>
