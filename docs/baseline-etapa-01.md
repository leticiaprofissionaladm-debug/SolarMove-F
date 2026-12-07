# 01. Linha de Base e Rastreabilidade — Solar Move

**Responsável:** Leticia Alves Lima  
**Data:** 07/12/2026  
**Status:** Concluído

## 1. Resumo do que foi feito
- **Controle de versão:** registrei os hashes iniciais e criei a branch `fix/evolucao-etapa-01` nos dois repositórios (`SolarMove-F` e `SolarMove-B`).
- **Configuração de ambiente e seed:** adicionei `SEED_ADMIN_EMAIL` e `SEED_ADMIN_PASSWORD` no `.env` local (e no `.env.example` do backend, sem segredos reais), além de ajustar o `prisma/seed.ts` para evitar duplicidade (`P2002`) nas categorias.
- **Instalação limpa:** clonei os dois repositórios em pasta temporária (`C:\Users\leticia.alima\teste-limpo-solarmove`) e executei `npm ci` para validar reprodutibilidade.
- **Validação de banco, lint e build:** executei geração do Prisma Client, verificação de migrations, seed, lint e build nos projetos.

## 2. Ambiente e Ferramentas
- **Node.js:** v22.19.0
- **npm:** 11.6.0
- **Git:** git version 2.41.0.windows.3

## 3. Evidências por Repositório

### Frontend (`SolarMove-F`)
- **Repositório:** https://github.com/leticiaprofissionaladm-debug/SolarMove-F.git
- **Hash inicial (HEAD):** `8cba7871516000988c54371308b8c4c548bd8570`
- **Branch de trabalho:** `fix/evolucao-etapa-01`
- **Instalação limpa (`npm ci`):** 200 pacotes instalados em 8s, 0 vulnerabilidades.
- **Lint (`npm run lint`):** 0 erros e 10 avisos (`oxlint`).
- **Build (`npm run build`):** concluído (`vite build`).

### Backend (`SolarMove-B`)
- **Repositório:** https://github.com/leticiaprofissionaladm-debug/SolarMove-B.git
- **Hash inicial (HEAD):** `13edab149bc996c070878009b22181d7f7b2598c`
- **Branch de trabalho:** `fix/evolucao-etapa-01`
- **Instalação limpa (`npm ci`):** 324 pacotes instalados em 20s; avisos `EBADENGINE` (`@angular-devkit/*` e `@nestjs/schematics` pedem Node `^22.22.3`); 6 vulnerabilidades reportadas (2 baixas, 4 altas).
- **Banco de dados e Prisma:** Prisma Client v6.19.3 gerado; 7 migrations verificadas no banco `test` (TiDB Cloud); `npx prisma db seed` executado duas vezes sem erro (1 admin, 5 categorias, 7 produtos).
- **Build (`npm run build`):** concluído (`npx prisma generate && nest build`).

## 4. Pendências e Observações Registradas
- **Lint do backend (`npm run lint`):** falhou com `'eslint' não é reconhecido como um comando interno ou externo...` (registrar e revisar dependências/script na etapa de qualidade).
- **Aviso do Prisma 7:** alerta sobre depreciação de `package.json#prisma` em versões futuras (projeto atualmente em v6.19.3).
- **Comando digitado incorretamente durante testes:** houve tentativa com `<URL_DO_REPO_...>` (redirecionamento no Windows), `npm ci` fora da pasta com `package-lock.json`, `px` em vez de `npx` e `npx run lint` em vez de `npm run lint`.
- **Pasta temporária de teste:** `C:\Users\leticia.alima\teste-limpo-solarmove` criada para validar o `npm ci` e pronta para remoção após registro.

## 5. Padronização `/api` e Auditoria Inicial
- **Backend (`src/main.ts`):** `app.setGlobalPrefix('api')` ativo, Swagger em `/api/docs`, `ValidationPipe` global e CORS liberado para origens locais e de produção.
- **Frontend (`apiRequest`):** lê `VITE_API_URL` (com fallback para `http://localhost:3000/api`), remove barras sobrando no final e garante o sufixo `/api` sem duplicar nem omitir o prefixo, além de normalizar a `/` inicial de cada endpoint e gerenciar tokens (`sm-admin-token` / `sm-customer-token`).
- **Resultado:** comunicação padronizada sob `/api`, evitando rotas duplicadas como `/api/api/...` ou chamadas sem o prefixo.
- **Lighthouse inicial:** pontuações `96 / 100 / 96 / 100` na auditoria.