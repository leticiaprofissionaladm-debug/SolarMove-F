# Matriz de Rastreabilidade — Etapa 01 (Solar Move)

**Projeto:** Solar Move (`SolarMove-F` / `SolarMove-B`)  
**Branch:** `fix/evolucao-etapa-01`  
**Responsável:** Leticia Alves Lima  
**Data:** 07/12/2026  

## 1. Rastreabilidade Técnica e de Infraestrutura

| ID | Requisito / Critério de Baseline | Implementação (Frontend / Backend) | Teste / Evidência Registrada | Status |
| :--- | :--- | :--- | :--- | :--- |
| REQ-01 | Padronizar chamadas HTTP sob `/api` e gerenciar tokens de sessão (`sm-admin-token` e `sm-customer-token`) sem duplicar prefixo | **Backend (`SolarMove-B`):** `src/main.ts` com `app.setGlobalPrefix('api')`, Swagger em `/api/docs`, `ValidationPipe` global e CORS configurado.<br>**Frontend (`SolarMove-F`):** utilitário `apiRequest` normalizando `VITE_API_URL` (fallback `http://localhost:3000/api`) e `/` inicial dos endpoints. | Conferência da normalização `/api` (sem `/api/api/...`) e validação de rotas/requisições no navegador e Swagger. | Validado |
| REQ-02 | Inicializar banco de dados e executar seed de forma idempotente, evitando erro de duplicidade (`P2002`) | **Backend (`SolarMove-B`):** `prisma/seed.ts` ajustado para categorias, `.env.example` documentado (sem segredos reais), Prisma Client `v6.19.3` e 7 migrations aplicadas no banco `test` (TiDB Cloud). | `npx prisma db seed` executado duas vezes consecutivas sem erro, mantendo 1 admin, 5 categorias e 7 produtos. | Validado |
| REQ-03 | Garantir reprodutibilidade de instalação de dependências e build nos dois repositórios | **Frontend & Backend:** `package-lock.json` versionado em `SolarMove-F` e `SolarMove-B`; scripts `npm ci` e `npm run build` (`vite build` no front e `npx prisma generate && nest build` no back). | `npm ci` executado em pasta temporária isolada (`C:\Users\leticia.alima\teste-limpo-solarmove`, removida após teste); builds concluídos com sucesso. | Validado |
| REQ-04 | Manter qualidade de código, ausência de erros críticos no console e métricas iniciais de performance/acessibilidade | **Frontend (`SolarMove-F`):** componentes de interface, `npm run lint` (`oxlint`), DevTools Console e auditoria Lighthouse. | Console sem erros em vermelho na navegação inicial; `npm run lint` com 0 erros e 10 avisos; Lighthouse inicial `96 / 100 / 96 / 100` (Desktop / Home). | Validado |

---

## 2. Rastreabilidade Funcional do E-Commerce

| ID | Requisito Funcional | Implementação (Frontend / Backend) | Teste / Evidência | Status na Etapa 01 |
| :--- | :--- | :--- | :--- | :--- |
| RF-01 | Navegar no catálogo, filtrar produtos e consultar detalhes de um item | **Frontend:** telas/rotas de catálogo e detalhes de produto.<br>**Backend:** endpoints REST sob `/api` para categorias e produtos. | Navegação manual pelas telas de catálogo/produto e conferência de respostas da API. | Mapeado para validação |
| RF-02 | Autenticar usuários (`customer` e `admin`) e proteger fluxos/rotas conforme perfil | **Frontend:** fluxos de login/conta e gestão de `sm-customer-token` / `sm-admin-token` via `apiRequest`.<br>**Backend:** endpoints de autenticação e guards/validações de acesso sob `/api`. | Verificação de envio de credenciais/tokens e acesso às áreas correspondentes. | Mapeado para validação |
| RF-03 | Gerenciar carrinho de compras, criar pedido e cancelar pedido | **Frontend:** estado/rota de carrinho e telas de pedidos.<br>**Backend:** endpoints e regras de criação/consulta/cancelamento de pedidos sob `/api`. | Teste manual adicionando itens ao carrinho, finalizando pedido e testando cancelamento. | Mapeado para validação |
| RF-04 | Administrar catálogo e operações da loja no painel administrativo | **Frontend:** rota/painel administrativo autenticado com `sm-admin-token`.<br>**Backend:** rotas protegidas sob `/api` para gestão administrativa. | Acesso autenticado com conta admin criada pelo seed e revisão das ações no painel. | Mapeado para validação |

---

## 3. Pontos de Atenção Registrados para Evolução

* **Lint do Backend (`SolarMove-B`):** `npm run lint` apresentou falha por `'eslint' não é reconhecido como um comando interno ou externo...` — revisar dependências/script na etapa de qualidade.
* **Avisos de ambiente e Prisma:** avisos `EBADENGINE` no `npm ci` do backend (Node `v22.19.0` vs requisitos `^22.22.3 || ^24.15.0 || >=26.0.0`), 6 vulnerabilidades reportadas pelo `npm audit` (2 baixas, 4 altas) e aviso de depreciação futura de `package.json#prisma` no Prisma `v6.19.3`.