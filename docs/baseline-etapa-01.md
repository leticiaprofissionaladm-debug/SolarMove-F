# 01. Linha de Base e Rastreabilidade — Solar Move

**Responsável:** Leticia Alves Lima  
**Data:** 07/12/2026  
**Status:** Em andamento  

## 1. Resumo do que foi feito
* **Controle de versão:** registrei os hashes iniciais e criei a branch `fix/evolucao-etapa-01` nos dois repositórios (`SolarMove-F` e `SolarMove-B`).
* **Configuração de ambiente e seed:** adicionei `SEED_ADMIN_EMAIL` e `SEED_ADMIN_PASSWORD` no `.env` local (e no `.env.example` do backend, sem segredos reais), além de ajustar o `prisma/seed.ts` para evitar duplicidade (`P2002`) nas categorias.
* **Instalação limpa:** clonei os dois repositórios em pasta temporária (`C:\Users\leticia.alima\teste-limpo-solarmove`), validei o `npm ci` e removi a pasta temporária após a conferência.
* **Validação de banco, lint e build:** executei geração do Prisma Client, verificação de migrations, seed, lint e build nos projetos.
* **Integração `/api` e baseline de navegador:** conferi a consistência do prefixo `/api` entre backend e frontend, validei o console do navegador sem erros críticos e registrei a pontuação inicial do Lighthouse.

## 2. Ambiente e Ferramentas
* **Node.js:** `v22.19.0`
* **npm:** `11.6.0`
* **Git:** `git version 2.41.0.windows.3`

## 3. Evidências por Repositório

### Frontend (`SolarMove-F`)
* **Repositório:** `https://github.com/leticiaprofissionaladm-debug/SolarMove-F.git`
* **Hash inicial (`HEAD`):** `8cba7871516000988c54371308b8c4c548bd8570`
* **Branch de trabalho:** `fix/evolucao-etapa-01`
* **Instalação limpa (`npm ci`):** 200 pacotes instalados em 8s, 0 vulnerabilidades.
* **Lint (`npm run lint`):** 0 erros e 10 avisos (`oxlint`).
* **Build (`npm run build`):** concluído (`vite build`).
* **Console do navegador:** sem erros em vermelho na navegação inicial.
* **Lighthouse inicial:** `96 / 100 / 96 / 100` (Desktop / Home).

### Backend (`SolarMove-B`)
* **Repositório:** `https://github.com/leticiaprofissionaladm-debug/SolarMove-B.git`
* **Hash inicial (`HEAD`):** `13edab149bc996c070878009b22181d7f7b2598c`
* **Branch de trabalho:** `fix/evolucao-etapa-01`
* **Instalação limpa (`npm ci`):** 324 pacotes instalados em 20s; avisos `EBADENGINE` (`@angular-devkit/*` e `@nestjs/schematics` pedem Node `^22.22.3`); 6 vulnerabilidades reportadas (2 baixas, 4 altas).
* **Banco de dados e Prisma:** Prisma Client `v6.19.3` gerado; 7 migrations verificadas no banco `test` (TiDB Cloud); `npx prisma db seed` executado duas vezes sem erro (1 admin, 5 categorias, 7 produtos).
* **Build (`npm run build`):** concluído (`npx prisma generate && nest build`).

### Coerência do Prefixo `/api`
* **Backend (`src/main.ts`):** `app.setGlobalPrefix('api')` ativo, Swagger em `/api/docs`, `ValidationPipe` global e CORS configurado para origens locais e de produção.
* **Frontend (`apiRequest`):** normaliza `VITE_API_URL` (fallback `http://localhost:3000/api`) garantindo o sufixo `/api` sem duplicar nem omitir o prefixo, normaliza `/` inicial do endpoint e gerencia `sm-admin-token` e `sm-customer-token`.

## 4. Pendências e Observações Registradas
* **Lint do backend (`npm run lint`):** falhou com `'eslint' não é reconhecido como um comando interno ou externo...` (revisar na etapa de qualidade).
* **Aviso do Prisma 7:** alerta sobre depreciação de `package.json#prisma` em versões futuras (projeto atualmente em `v6.19.3`).
* **Comandos digitados incorretamente nos testes:** `<URL_DO_REPO_...>` (redirecionamento no Windows), `npm ci` fora da pasta com lockfile, `px` em vez de `npx` e `npx run lint` em vez de `npm run lint`.
* **Pasta temporária:** `C:\Users\leticia.alima\teste-limpo-solarmove` criada para testar o `npm ci` e removida após a validação.

## 5. Próximos Passos da Etapa 01
1. Mapear e documentar as rotas principais do frontend e os endpoints da API.
2. Criar a matriz **Requisito → Implementação → Teste** em `docs/matriz-rastreabilidade.md`.
3. Adicionar os diagramas em `docs/diagramas/`.