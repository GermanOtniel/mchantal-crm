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
