# Diagrama de Casos de Uso — Solar Move

```mermaid
flowchart LR
    Visitante --> UC1[Ver catálogo e filtrar produtos]
    Visitante --> UC2[Ver detalhes do produto]
    Visitante --> UC3[Gerenciar carrinho]
    Cliente --> UC1
    Cliente --> UC2
    Cliente --> UC3
    Cliente --> UC4[Fazer login / gerenciar conta]
    Cliente --> UC5[Realizar ou cancelar pedido]
    Admin --> UC6[Fazer login admin]
    Admin --> UC7[Gerenciar produtos e pedidos]