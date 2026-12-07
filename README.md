<svg width="560" height="128" viewBox="0 0 560 128" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="SOLAR MOVE — Frontend">
  <defs>
    <linearGradient id="smFrontGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#c5a467" />
      <stop offset="100%" stop-color="#e5c992" />
    </linearGradient>
  </defs>
  <rect width="560" height="128" rx="16" fill="#1c1917" />
  <rect x="1.5" y="1.5" width="557" height="125" rx="14.5" fill="none" stroke="#c5a467" stroke-opacity="0.45" />
  <circle cx="74" cy="64" r="30" fill="none" stroke="url(#smFrontGrad)" stroke-width="3" />
  <circle cx="74" cy="64" r="11" fill="url(#smFrontGrad)" />
  <line x1="74" y1="22" x2="74" y2="30" stroke="url(#smFrontGrad)" stroke-width="3" stroke-linecap="round" />
  <line x1="74" y1="98" x2="74" y2="106" stroke="url(#smFrontGrad)" stroke-width="3" stroke-linecap="round" />
  <line x1="32" y1="64" x2="40" y2="64" stroke="url(#smFrontGrad)" stroke-width="3" stroke-linecap="round" />
  <line x1="108" y1="64" x2="116" y2="64" stroke="url(#smFrontGrad)" stroke-width="3" stroke-linecap="round" />
  <text x="126" y="62" fill="#faf7f5" font-family="system-ui, -apple-system, sans-serif" font-size="30" font-weight="700" letter-spacing="3">SOLAR MOVE</text>
  <text x="128" y="88" fill="#c5a467" font-family="system-ui, -apple-system, sans-serif" font-size="13" font-weight="600" letter-spacing="2.2">MODA FITNESS • FRONTEND WEB</text>
</svg>

Interface web · React + TypeScript + Vite

Acessar aplicação · Repositório Frontend · Backend

Interface web do Solar Move, plataforma de moda fitness voltada à apresentação de looks, catálogo de produtos, navegação responsiva, recursos de acessibilidade, otimização de carregamento e integração com os serviços da aplicação.

Acesse a aplicação

Frontend publicado: https://solarmove-f.onrender.com

Repositório frontend: https://github.com/leticiaprofissionaladm-debug/SolarMove-F

Serviço de backend: https://solarmove-b.onrender.com

Recursos

Catálogo de produtos, looks em destaque, categorias, detalhes e fluxo de compra/carrinho.

Navegação responsiva adaptada a diferentes tamanhos de tela e temas (claro e modo escuro).

Carregamento otimizado de mídia, fontes e divisão de código para melhor desempenho.

Integração com API para consulta de produtos, looks, autenticação, pedidos e operações da loja.

Acessibilidade

O projeto conta com widget de acessibilidade e suporte a tecnologias assistivas:

Leitura em voz alta (window.speechSynthesis) para texto selecionado ou conteúdo principal da página, com controle para iniciar e parar.

Fonte amigável para leitura com espaçamento ampliado entre letras, palavras e linhas.

Destaque de foco reforçado (:focus-visible) para navegação por teclado.

Controle de foco no painel aberto (Tab e Shift+Tab), fechamento com Escape e devolução de foco ao botão de abertura.

Modo escuro e integração com VLibras para tradução em Libras.

Tecnologias

React e TypeScript

Vite

CSS / temas e estilos dedicados a acessibilidade

Integração HTTP com API REST

Estrutura de pastas

SolarMove-F/
├── public/                 # Arquivos estáticos, logo e imagens de looks
├── src/
│   ├── components/         # Componentes visuais e widget de acessibilidade
│   ├── pages/              # Páginas e fluxos da aplicação
│   ├── services/           # Serviços HTTP e tipagens de dados
│   ├── styles/             # Estilos globais, temas e acessibilidade
│   └── main.tsx            # Ponto de entrada da aplicação
├── index.html              # Documento HTML base, meta tags e inicialização do VLibras
├── package.json            # Scripts e dependências do projeto
└── tsconfig.json           # Configurações do TypeScript


Pré-requisitos

Node.js (versão 18 ou superior)

npm

Backend do Solar Move em execução ou publicado (quando utilizar dados dinâmicos da API)

Comece aqui — do zero

Instale o Git e o Node.js e abra o terminal na pasta desejada.

Clone o repositório e instale as dependências:

git clone https://github.com/leticiaprofissionaladm-debug/SolarMove-F.git
cd SolarMove-F
npm install


Crie um arquivo .env na raiz do projeto com base no .env.example (sem versionar credenciais ou segredos):

VITE_API_URL=https://solarmove-b.onrender.com


Inicie o servidor de desenvolvimento:

npm run dev


Abra o endereço exibido no terminal (normalmente http://localhost:5173).

Para quem só quer usar a aplicação: não é necessário instalar nada; acesse Solar Move online.

Variáveis de ambiente

Crie um arquivo .env na raiz do projeto:

VITE_API_URL=http://localhost:3000


Ou apontando para o backend publicado:

VITE_API_URL=https://solarmove-b.onrender.com


Não exponha tokens, senhas ou chaves privadas em variáveis VITE_, pois elas ficam presentes no bundle enviado ao navegador.

Banco de dados, migrations e seed

Frontend (SolarMove-F): consome a API configurada em VITE_API_URL e não executa comandos diretos de banco de dados.

Backend / banco de dados: ao configurar o ambiente completo com banco de dados, aplique as migrations e o seed no serviço de backend antes de validar fluxos que dependem de registros persistidos:

# Comandos executados no repositório de backend (SolarMove-B)
npx prisma migrate deploy
npx prisma db seed


Scripts e testes

# Iniciar ambiente de desenvolvimento
npm run dev

# Executar testes automatizados
npm test

# Gerar build de produção (pasta dist/)
npm run build

# Pré-visualizar o build de produção localmente
npm run preview


Publicação no Render

A aplicação frontend é publicada em https://solarmove-f.onrender.com:

Configuração

Valor

Branch

main

Build Command

npm install && npm run build

Publish Directory

dist

Variável de ambiente

VITE_API_URL=https://solarmove-b.onrender.com

Deploy automático: envios para a branch configurada (git push origin main) iniciam o build automaticamente quando o Auto-Deploy está ativado.

Deploy manual: no painel do Render, acesse o serviço → Deploys → Manual Deploy → Deploy latest commit e acompanhe os logs.

Sempre que alterar variáveis VITE_, faça um novo build/deploy para que sejam incorporadas à aplicação.

Problemas frequentes

Catálogo ou dados da API não carregam

Verifique se o endereço em VITE_API_URL está acessível e respondendo.

Confira se o backend permite a origem do frontend nas configurações de CORS.

Abra as ferramentas do desenvolvedor (F12 → Console e Network) para identificar falhas de rede ou status HTTP.

Caso tenha alterado VITE_API_URL no Render, dispare um novo deploy para recompilar o bundle.

Desenvolvido por Leticia Alves Lima · Projeto Solar Move
