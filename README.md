# Career Command Center

Tablero de mando local para gestionar candidaturas laborales, reutilizar respuestas a formularios de aplicación, preparar fichas de empresa/puesto y entrenar entrevistas técnicas y behavioral.

## Características clave

- **Embudo visual de 15 estados** con icono y color por estado, detección automática de procesos sin respuesta (>30 días → `ghosted`), pausa con recordatorio (`on_hold`) y cambio manual auditado con comentarios.
- **Filtros, búsqueda y ordenación** por estado, fecha, perfil/foco, empresa o puesto.
- **Entrada rápida** compatible con altas desde el tablero o desde agentes de IA (archivo YAML versionable).
- **Banco buscable de preguntas/respuestas de formularios (`application_qa`)** para no perder ni repetir respuestas clave entre candidaturas.
- **Ficha de entrevista + práctica activa:** resumen de oferta/empresa, contactos, links, historial, entrenamiento por oferta, pruebas técnicas y banco de historias STAR (ES y EN) con consejos por etapa.
- **Privacidad por diseño:** el repositorio no incluye datos personales; lee `CAREER_DATA_DIR` desde `.env` y trae un dataset ficticio en `data/sample/` para pruebas y demo.

## Arquitectura

- **Backend (`backend/`):** Python + FastAPI + Pydantic + pytest con arquitectura hexagonal ligera (`domain/`, `application/`, `infrastructure/`) y puerto `OfferRepository` (implementación inicial YAML, intercambiable a SQLite).
- **Frontend (`frontend/`):** Vite + React + TypeScript + Tailwind CSS + TanStack Query + Vitest.

## Configuración local

```bash
cp .env.example .env
# Opcional: editar CAREER_DATA_DIR en .env para apuntar a tu directorio privado
```

Consulta la especificación completa y el roadmap en [docs/REQUIREMENTS.md](docs/REQUIREMENTS.md).
