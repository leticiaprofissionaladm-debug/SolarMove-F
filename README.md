Solar Move — Moda Fitness

Aplicação web de moda fitness desenvolvida para o projeto Solar Move, com foco em catálogo de produtos, navegação responsiva, recursos de acessibilidade, boa performance de carregamento e integração com os serviços da aplicação.

Acesso e Repositório

Aplicação em produção: https://solarmove-f.onrender.com

Repositório: https://github.com/leticiaprofissionaladm-debug/SolarMove-F

Funcionalidades e Destaques

Catálogo e navegação: visualização de looks, produtos, categorias, detalhes, carrinho e fluxos integrados à API.

Acessibilidade: widget com leitura em voz alta (window.speechSynthesis), fonte amigável para leitura, destaque de foco para navegação por teclado (:focus-visible), foco preso no painel aberto (Tab / Shift+Tab), fechamento com Escape, modo escuro e suporte ao widget VLibras.

Performance e boas práticas: carregamento otimizado de fontes e mídia, divisão de código/carregamento sob demanda e validação com Lighthouse.

Estrutura de Pastas

SolarMove-F/
├── public/                 # Arquivos estáticos e imagens públicas
├── src/
│   ├── components/         # Componentes visuais e widget de acessibilidade
│   ├── pages/              # Páginas e fluxos da aplicação
│   ├── services/           # Serviços HTTP e contratos tipados
│   ├── styles/             # Estilos globais, temas e acessibilidade
│   └── main.tsx            # Ponto de entrada da aplicação
├── index.html              # Documento HTML base, meta tags e VLibras
├── package.json            # Scripts e dependências do projeto
└── tsconfig.json           # Configurações do TypeScript


Pré-requisitos e Instalação

Antes de começar, tenha instalado na máquina:

Node.js (versão 18 ou superior)

npm (ou outro gerenciador de pacotes compatível)

Para instalar as dependências do projeto:

npm install


Variáveis de Ambiente

Crie um arquivo .env na raiz do projeto a partir de um .env.example (sem versionar credenciais ou segredos no repositório):

VITE_API_URL=https://solarmove-b.onrender.com


Banco de Dados, Migrations e Seed

No frontend (SolarMove-F): a aplicação consome os endpoints da API configurada em VITE_API_URL e não executa comandos diretos de banco de dados.

No backend (SolarMove-B) / ambiente integrado: quando houver banco de dados configurado no serviço de API, aplique as migrations e o seed conforme a documentação do repositório do backend antes de iniciar os fluxos que dependem de dados persistidos:

# Exemplo de comandos executados no projeto de backend / banco
npx prisma migrate deploy
npx prisma db seed


Execução, Testes e Build

# Iniciar ambiente de desenvolvimento
npm run dev

# Executar testes automatizados (quando configurados no projeto)
npm test

# Gerar build de produção (pasta dist/)
npm run build

# Pré-visualizar o build de produção localmente
npm run preview


Publicação

A aplicação é publicada no Render em https://solarmove-f.onrender.com:

Deploy automático: envios para a branch configurada (git push origin main) disparam o build automaticamente quando o Auto-Deploy está ativado no serviço.

Deploy manual: no painel do Render, abra o serviço → Deploys → Manual Deploy → Deploy latest commit e acompanhe os logs até a conclusão.
