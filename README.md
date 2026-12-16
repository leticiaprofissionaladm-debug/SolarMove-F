<p align="center">
  <img src="./public/logo.webp" alt="Logo Solar Move" width="160" />
</p>

<h1 align="center">Solar Move — Plataforma de Moda Fitness</h1>

<p align="center">
  <strong>Plataforma de moda fitness | React + TypeScript + Vite</strong><br />
  <a href="https://solarmove-f.onrender.com">Acessar Solar Move</a> ·
  <a href="https://github.com/leticiaprofissionaladm-debug/SolarMove-F">Frontend no GitHub</a> ·
  <a href="https://github.com/leticiaprofissionaladm-debug/SolarMove-B">Backend no GitHub</a> ·
  <a href="https://solarmove-b.onrender.com/api/docs">Swagger API</a>
</p>

---

## Sobre o Projeto

O **Solar Move** é uma plataforma de moda fitness feminina e artigos esportivos, desenvolvida para oferecer uma experiência de compra moderna, intuitiva, responsiva (**Mobile First**) e acessível (**WCAG 2.2 AA**), integrando catálogo com variantes por cor e tamanho, carrinho dinâmico, cálculo de frete, checkout idempotente e painel administrativo completo.


---

## Funcionalidades

* **Catálogo e Vitrine (`HeroLooks`):** busca textual, filtros por categoria, cor e disponibilidade, além de seleção de variantes (tamanho e cor) com estoque individual em tempo real.
* **Sacola e Checkout (`CartDrawer`):** cálculo de frete por CEP no servidor, preenchimento automático de endereço via ViaCEP, validação de CPF e geração de `Idempotency-Key` para evitar pedidos duplicados.
* **Área do Cliente (`CustomerOrdersModal`):** cadastro e autenticação via JWT, recuperação/redefinição de senha e histórico de compras separado entre pedidos **Ativos** e **Cancelados**, com opção de cancelamento self-service e estorno automático de estoque.
* **Painel Administrativo:** gestão completa de produtos, variantes (SKU, cor, tamanho, estoque), categorias, destaques (`HeroLooks`), pedidos (status e pagamento), usuários e lançamentos financeiros.
* **Acessibilidade e Qualidade:** HTML5 semântico, navegação completa por teclado, alto contraste, widget de acessibilidade (`AccessibilityWidget`), suporte a `prefers-reduced-motion` e integração com **VLibras**.
* **Integração Full Stack:** comunicação RESTful autenticada com prefixo padronizado `/api` (`apiRequest`).

---

## Tecnologias e Instalações Utilizadas

### Ambiente e Ferramentas
* **Node.js:** `v22.19.0`
* **npm:** `11.6.0`
* **TypeScript:** `5.x`
* **Bundler:** Vite (`6.x` / `7.x`)
* **Hospedagem e Mídia:** Render (Static Site), TiDB Cloud (MySQL) e Cloudinary (`res.cloudinary.com`)

### Dependências de Produção (`dependencies`)
* **Núcleo UI:** `react`, `react-dom`
* **Ícones e Interface:** `lucide-react`
* **Integrações Externas (Script / API):** **VLibras** (acessibilidade em Libras) e **ViaCEP** (consulta de endereço por CEP)

### Dependências de Desenvolvimento e Qualidade (`devDependencies`)
* **Build e Plugin React:** `vite`, `@vitejs/plugin-react`
* **Tipagem Estática:** `typescript`, `@types/react`, `@types/react-dom`
* **Lint e Qualidade de Código:** `oxlint` / `eslint`

### Ecossistema Backend Integrado (`SolarMove-B`)
* **Backend:** Node.js, NestJS (`11.x`), Prisma ORM (`v6.19.3`), JWT, Helmet, Throttler, Swagger (`/api/docs`)
* **Banco de Dados:** MySQL / TiDB Cloud

---

## Como Executar Localmente

### 1. Clone o repositório e instale as dependências
```bash
git clone [https://github.com/leticiaprofissionaladm-debug/SolarMove-F.git](https://github.com/leticiaprofissionaladm-debug/SolarMove-F.git)
cd SolarMove-F
npm ci
