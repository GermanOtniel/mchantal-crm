# Madame Chantal — CRM Frontend

## Stack

| Herramienta | Uso |
|---|---|
| Vite + React 18 + TypeScript | Base |
| React Router v7 | Routing SPA |
| Tailwind CSS v4 | Estilos |
| TanStack Query v5 | Estado del servidor / caché |
| Axios | Cliente HTTP |
| Zustand | Estado de UI global |
| React Hook Form + Zod | Formularios y validación |
| Sonner | Notificaciones toast |
| Lucide React | Iconos |

## Setup

```bash
npm install
cp .env.example .env
npm run dev
```

## Módulos

- **Campañas** (`/campaigns`): alta/edición con editor de flujo conversacional.
- **Diccionarios** (`/dictionaries`): diccionarios reutilizables de matchers (clasificadores de texto libre). Incluye el preset de sistema `estados-de-mexico` (32 estados). Se pueden clonar, editar y probar en vivo.
- **Ejecutivos** (`/executives`): usuarios marcados como ejecutivo, con perfil de cobertura (qué estados/zonas atienden) para la asignación automática.
- **Leads** (`/leads`): listado de leads inscritos con sus respuestas detectadas y la asignación (ejecutivo/pool/pendiente manual).

## Editor de flujo conversacional

Tipos de nodo:

- **Pregunta (interactive_buttons)**: hasta 3 botones; cada botón lleva a un sub-nodo.
- **Cierre (text_message)**: mensaje de cierre; puede encadenar a otro nodo (`nextNodeId`).
- **Pregunta abierta (text_input)**: texto libre clasificado contra un diccionario; destino general (`defaultTransition`) + excepciones por categoría; puede disparar **asignación** (pool por cobertura / ejecutivo fijo / pendiente manual) con `{{answers.X}}`.
- **Captura libre (free_text)**: texto libre **sin clasificar**, se guarda en `answers[storeAs]` y avanza (`nextNodeId`) o termina el flujo.

Los nodos compartidos (convergencia: varias ramas al mismo nodo) se colapsan independientemente por rama.

## Estructura

```
src/
├── components/
│   ├── layout/     # AppLayout, Sidebar
│   └── shared/     # PageLoader y componentes globales
├── lib/
│   ├── axios.ts    # Cliente HTTP con interceptores JWT
│   ├── queryClient.ts
│   └── utils.ts    # cn() helper
├── store/
│   ├── authStore.ts  # Sesión del usuario
│   └── uiStore.ts    # Estado de UI (sidebar)
├── styles/
│   └── globals.css   # Variables de tema + Tailwind
├── App.tsx           # Rutas — se llena por módulo
└── main.tsx          # Providers
```
