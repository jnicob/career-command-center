import type { Locale } from "../i18n/messages";

export interface TechnicalDrill {
  readonly id: string;
  readonly stack: string;
  readonly title: Record<Locale, string>;
  readonly prompt: Record<Locale, string>;
  readonly checklist: Record<Locale, readonly string[]>;
}

export interface StagePlaybook {
  readonly id: "recruiter" | "technical" | "architecture" | "closing";
  readonly title: Record<Locale, string>;
  readonly checklist: Record<Locale, readonly string[]>;
  readonly smartQuestions: Record<Locale, readonly string[]>;
}

export const TECHNICAL_DRILLS: readonly TechnicalDrill[] = [
  {
    id: "react-ts",
    stack: "React / TS",
    title: {
      en: "Typed Async Table & Form Boundary",
      es: "Tabla asíncrona tipada y validación de formulario",
    },
    prompt: {
      en: "Build a filterable, paginated React + TypeScript list with TanStack Query cancellation, Zod runtime validation, and accessible error/empty states.",
      es: "Construye un listado paginado y filtrable en React + TypeScript con cancelación en TanStack Query, validación Zod en tiempo de ejecución y estados accesibles de error/vacío.",
    },
    checklist: {
      en: [
        "Validate unknown API payloads at the boundary with Zod",
        "Include every filter/sort/page dependency in queryKey",
        "Ensure keyboard focus, aria-sort, and polite live regions",
      ],
      es: [
        "Validar payloads unknown en la frontera con Zod",
        "Incluir cada filtro/orden/página en la queryKey",
        "Garantizar foco por teclado, aria-sort y live regions",
      ],
    },
  },
  {
    id: "python-fastapi",
    stack: "Python / FastAPI",
    title: {
      en: "Hexagonal Endpoint with Atomic Persistence",
      es: "Endpoint hexagonal con persistencia atómica",
    },
    prompt: {
      en: "Design a FastAPI endpoint backed by a Protocol repository port, domain invariants, explicit error mapping, and TDD tests using an in-memory fake.",
      es: "Diseña un endpoint FastAPI respaldado por un puerto Protocol, invariantes de dominio, mapeo explícito de errores y tests TDD con repositorio en memoria.",
    },
    checklist: {
      en: [
        "Keep domain/ free of FastAPI, Pydantic, and storage imports",
        "Map domain errors to machine-readable HTTP status + error.code",
        "Guard concurrent read-modify-write under a lock or transaction",
      ],
      es: [
        "Mantener domain/ libre de imports de FastAPI, Pydantic y persistencia",
        "Mapear errores de dominio a códigos HTTP y error.code estables",
        "Proteger read-modify-write concurrentes con lock o transacción",
      ],
    },
  },
  {
    id: "architecture-api",
    stack: "API / Hexagonal",
    title: {
      en: "High-Reliability Integration Gateway Design",
      es: "Diseño de gateway de integración de alta fiabilidad",
    },
    prompt: {
      en: "Architect an OpenAPI-first integration service handling idempotent retries, backpressure, schema evolution, and structured observability.",
      es: "Diseña un servicio de integración OpenAPI-first con reintentos idempotentes, backpressure, evolución de esquemas sin breaking changes y observabilidad estructurada.",
    },
    checklist: {
      en: [
        "Clarify SLOs, throughput, failure modes, and data sensitivity first",
        "Separate sync validation from async delivery (queues + DLQ)",
        "Explain trade-offs, bottlenecks, and incremental rollout strategy",
      ],
      es: [
        "Aclarar primero SLOs, caudal, modos de fallo y sensibilidad de datos",
        "Separar validación síncrona de entrega asíncrona (colas + DLQ)",
        "Explicar trade-offs, cuellos de botella y estrategia de despliegue",
      ],
    },
  },
  {
    id: "healthcare-fhir",
    stack: "HL7 / FHIR",
    title: {
      en: "HL7 v2 ADT/ORU to FHIR R4 Mapping Pipeline",
      es: "Pipeline de mapeo HL7 v2 ADT/ORU a FHIR R4",
    },
    prompt: {
      en: "Walk through ingesting HL7 v2 messages from hospital EHRs, normalizing patient identifiers, validating FHIR R4 resources, and auditing PHI access.",
      es: "Explica la ingesta de mensajes HL7 v2 desde EHR hospitalarios, normalización de identificadores de paciente, validación FHIR R4 y auditoría de acceso a PHI.",
    },
    checklist: {
      en: [
        "Address identifier reconciliation (MPI / assigning authority)",
        "Handle partial/malformed segments without blocking the stream",
        "Cover encryption in transit/at rest, least privilege, and redaction in logs",
      ],
      es: [
        "Abordar reconciliación de identificadores (MPI / autoridad emisora)",
        "Gestionar segmentos malformados sin bloquear el flujo",
        "Cubrir cifrado en tránsito/reposo, mínimo privilegio y redacción en logs",
      ],
    },
  },
  {
    id: "sql-debugging",
    stack: "SQL / Debugging",
    title: {
      en: "N+1 Query & Production Latency Triage",
      es: "Diagnóstico de N+1 y latencia en producción",
    },
    prompt: {
      en: "An endpoint jumped from 80ms to 2.4s p95 after a release. Outline your systematic investigation using logs, traces, EXPLAIN ANALYZE, and indexing.",
      es: "Un endpoint pasó de 80 ms a 2.4 s en p95 tras un despliegue. Detalla tu investigación sistemática con logs, trazas, EXPLAIN ANALYZE e índices.",
    },
    checklist: {
      en: [
        "Isolate whether latency is CPU, DB I/O, lock contention, or upstream",
        "Inspect EXPLAIN ANALYZE for sequential scans and high-cardinality joins",
        "Verify fix with a regression test and post-deploy p95/p99 metrics",
      ],
      es: [
        "Aislar si la latencia viene de CPU, I/O de BD, bloqueos o terceros",
        "Revisar EXPLAIN ANALYZE buscando seq scans y joins costosos",
        "Verificar la solución con test de regresión y métricas p95/p99",
      ],
    },
  },
];

export const STAGE_PLAYBOOKS: readonly StagePlaybook[] = [
  {
    id: "recruiter",
    title: {
      en: "Recruiter / Screening",
      es: "Recruiter / Screening",
    },
    checklist: {
      en: [
        "Deliver a crisp 90-second pitch aligned with the posting's core stack and domain",
        "State target salary/rate range calmly with flexibility based on total scope",
        "Confirm work mode, contract type, timeline, and upcoming interview stages",
      ],
      es: [
        "Presentar un pitch claro de 90 segundos alineado con el stack y dominio del puesto",
        "Indicar rango salarial/tarifa con serenidad y sujeto al paquete completo",
        "Confirmar modalidad remota, tipo de contrato, plazos y fases del proceso",
      ],
    },
    smartQuestions: {
      en: [
        "What problem is the team hoping this hire will solve in the first 90 days?",
        "What does the full interview loop look like and who will I meet?",
        "How is the engineering team structured between product, platform, and QA?",
      ],
      es: [
        "¿Qué problema principal espera el equipo resolver con esta incorporación en los primeros 90 días?",
        "¿Cómo es el proceso completo de entrevistas y con quién hablaría en las siguientes fases?",
        "¿Cómo se organiza el equipo de ingeniería entre producto, plataforma y QA?",
      ],
    },
  },
  {
    id: "technical",
    title: {
      en: "Technical / Live Coding",
      es: "Técnica / Live Coding",
    },
    checklist: {
      en: [
        "Restate requirements and clarify edge cases before writing code",
        "Think aloud: outline a clean baseline first, then iterate and test boundaries",
        "Discuss time/space complexity, error handling, and testability explicitly",
      ],
      es: [
        "Reformular requisitos y aclarar casos límite antes de escribir código",
        "Pensar en voz alta: plantear primero una solución limpia y luego iterar con tests",
        "Comentar complejidad temporal/espacial, manejo de errores y testabilidad",
      ],
    },
    smartQuestions: {
      en: [
        "What does your code review and automated testing workflow look like today?",
        "What technical debt or scaling constraint is the team prioritizing this quarter?",
      ],
      es: [
        "¿Cómo funciona hoy vuestro flujo de code review y testing automatizado?",
        "¿Qué deuda técnica o reto de escalado está priorizando el equipo este trimestre?",
      ],
    },
  },
  {
    id: "architecture",
    title: {
      en: "Architecture / System Design",
      es: "Arquitectura / System Design",
    },
    checklist: {
      en: [
        "Anchor on functional + non-functional requirements (scale, latency, security, consistency)",
        "Start high-level (components & boundaries), then dive into data model and failure modes",
        "Articulate explicit trade-offs rather than claiming one silver-bullet design",
      ],
      es: [
        "Anclar requisitos funcionales y no funcionales (escala, latencia, seguridad, consistencia)",
        "Empezar por vista de alto nivel y profundizar en modelo de datos y modos de fallo",
        "Explicar trade-offs concretos en lugar de vender una única solución perfecta",
      ],
    },
    smartQuestions: {
      en: [
        "How are architectural decisions documented and evolved across teams?",
        "What is the hardest reliability or integration incident the team learned from recently?",
      ],
      es: [
        "¿Cómo documentáis y evolucionáis las decisiones de arquitectura entre equipos?",
        "¿Cuál ha sido el incidente de fiabilidad o integración más complejo del que aprendisteis recientemente?",
      ],
    },
  },
  {
    id: "closing",
    title: {
      en: "Final / Cultural & Negotiation",
      es: "Final / Cultural y Negociación",
    },
    checklist: {
      en: [
        "Prepare 3 concise STAR stories covering ownership, cross-team conflict, and technical mentorship",
        "Connect your past measurable outcomes directly to the company's roadmap",
        "Evaluate total compensation (base, variable, remote setup, learning budget, PTO) before accepting",
      ],
      es: [
        "Preparar 3 historias STAR concisas sobre ownership, resolución de conflictos y mentoría técnica",
        "Conectar tus resultados medibles previos directamente con el roadmap de la empresa",
        "Evaluar compensación total (base, variable, equipamiento remoto, formación, vacaciones) antes de aceptar",
      ],
    },
    smartQuestions: {
      en: [
        "How is senior engineering impact measured after 6 and 12 months?",
        "What differentiates engineers who thrive here from those who struggle?",
      ],
      es: [
        "¿Cómo se mide el impacto de un ingeniero senior a los 6 y 12 meses?",
        "¿Qué diferencia a los ingenieros que brillan aquí de los que les cuesta adaptarse?",
      ],
    },
  },
];
