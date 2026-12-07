# Matriz de Rastreabilidade — Etapa 01 (Solar Move)

**Projeto:** Solar Move (`SolarMove-F` / `SolarMove-B`)  
**Responsável:** Leticia Alves Lima  
**Data:** 07/12/2026  

| ID | Requisito / Funcionalidade | Implementação (Frontend / Backend) | Teste / Evidência |
| :--- | :--- | :--- | :--- |
| REQ-01 | Padronizar chamadas HTTP sob `/api` e autenticar perfis (`admin` e `customer`) | `SolarMove-B`: `src/main.ts` (`setGlobalPrefix('api')`, Swagger `/api/docs`); `SolarMove-F`: cliente `apiRequest` (`VITE_API_URL`, `sm-admin-token`, `sm-customer-token`) | Conferência de normalização `/api` sem duplicação e testes manuais de requisições |
| REQ-02 | Inicializar banco de dados e seed de forma idempotente (sem erro `P2002`) | `SolarMove-B`: `prisma/seed.ts`, `.env.example`, Prisma Client `v6.19.3`, 7 migrations no banco `test` (TiDB Cloud) | `npx prisma db seed` executado 2x sem erro (1 admin, 5 categorias, 7 produtos) |
| REQ-03 | Garantir reprodutibilidade de instalação de dependências e build | `SolarMove-F` e `SolarMove-B`: `package-lock.json`, `npm ci`, `npm run build` | `npm ci` em ambiente limpo (`teste-limpo-solarmove`, removido após teste) e build concluído |
| REQ-04 | Manter qualidade visual, acessibilidade e ausência de erros críticos no navegador | `SolarMove-F`: componentes/telas, `npm run lint` (`oxlint`), DevTools Console e Lighthouse | Console sem erros em vermelho; Lighthouse `96 / 100 / 96 / 100` (Desktop / Home) |
| REQ-05 | Exibir catálogo, filtrar produtos e visualizar detalhes do item | `SolarMove-F`: rotas/componentes de catálogo e produto; `SolarMove-B`: endpoints de produtos e categorias | Navegação manual no catálogo, aplicação de filtros e abertura de produto |
| REQ-06 | Gerenciar carrinho, realizar pedido e cancelar pedido | `SolarMove-F`: rotas/estados de carrinho e pedidos; `SolarMove-B`: endpoints/regras de pedidos | Fluxo manual de adicionar ao carrinho, finalizar pedido e cancelar pedido |
| REQ-07 | Operar área administrativa para gerenciar recursos do e-commerce | `SolarMove-F`: rota/painel admin com `sm-admin-token`; `SolarMove-B`: rotas protegidas de administração | Acesso autenticado como admin e validação de ações administrativas |