# Diagrama de Navegação — Solar Move

```mermaid
flowchart TD
    H[Home / Catálogo] --> P[Detalhes do Produto]
    H --> C[Carrinho]
    P --> C
    C --> L[Login / Conta do Cliente]
    C --> O[Finalizar / Acompanhar Pedido]
    H --> A[Login / Painel Admin]