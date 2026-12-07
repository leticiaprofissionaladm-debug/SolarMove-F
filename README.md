 <div align="center">

![SOLAR MOVE](https://raw.githubusercontent.com/leticiaprofissionaladm-debug/SolarMove-F/main/public/logo.jpg)

**Plataforma de moda fitness | React + TypeScript + Vite**

[![Frontend](https://img.shields.io/badge/Frontend-React%20%2B%20Vite-c86d51?style=for-the-badge)](https://solarmove-f.onrender.com)
[![Backend](https://img.shields.io/badge/Backend-NestJS-4a252d?style=for-the-badge)](https://solarmove-b.onrender.com)

[**Acessar Solar Move**](https://solarmove-f.onrender.com) · [Frontend no GitHub](https://github.com/leticiaprofissionaladm-debug/SolarMove-F) · [Backend no GitHub](https://github.com/leticiaprofissionaladm-debug/SolarMove-B)

</div>

---

## Sobre o projeto

O **Solar Move** é uma plataforma de moda fitness e artigos esportivos, desenvolvida para oferecer uma experiência de compra moderna, intuitiva, responsiva e acessível.

## Funcionalidades

- Catálogo com busca, filtros e variações de produtos.
- Carrinho e gerenciamento de pedidos.
- Painel administrativo para produtos, estoque e pedidos.
- Cadastro e autenticação de clientes.
- Recursos de acessibilidade e suporte a VLibras.
- Integração com API para gerenciamento dos dados.

## Tecnologias

- **Frontend:** React, TypeScript, Vite e CSS.
- **Backend:** Node.js, NestJS e Prisma.
- **Banco de dados:** MySQL.
- **Hospedagem:** Render.

## Como executar localmente

**1. Clone o repositório:**

```bash
git clone https://github.com/leticiaprofissionaladm-debug/SolarMove-F.git
cd SolarMove-F
```

**2. Instale as dependências:**

```bash
npm install
```

**3. Configure o arquivo `.env`:**

```env
VITE_API_URL=https://solarmove-b.onrender.com
```

Para utilizar o backend local:

```env
VITE_API_URL=http://localhost:3000/api
```

**4. Inicie o projeto:**

```bash
npm run dev
```

Acesse o endereço indicado no terminal, normalmente `http://localhost:5173`.

## Scripts disponíveis

| Comando | Descrição |
|---|---|
| `npm run dev` | Inicia o ambiente de desenvolvimento |
| `npm run build` | Gera a versão de produção |
| `npm run preview` | Visualiza o build |
| `npm run lint` | Executa a verificação de código |

## Publicação

O frontend está hospedado no Render como Static Site.

- **Build Command:** `npm install && npm run build`
- **Publish Directory:** `dist`
- **Branch:** `main`
- **Variável:** `VITE_API_URL=https://solarmove-b.onrender.com`

---

**Solar Move — Movimente-se com estilo.**
