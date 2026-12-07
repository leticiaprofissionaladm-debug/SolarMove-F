# Diagrama de Arquitetura — Solar Move

```mermaid
flowchart LR
    U[Usuário: Visitante / Cliente / Admin] --> F[SolarMove-F: Frontend React + Vite]
    F -->|apiRequest + VITE_API_URL /api| B[SolarMove-B: Backend NestJS]
    B --> SW[/api/docs Swagger/]
    B --> P[Prisma ORM v6.19.3]
    P --> DB[(TiDB Cloud - banco test)]