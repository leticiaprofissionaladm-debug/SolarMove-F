# Diagrama de Sequência: Compra e Cancelamento — Solar Move

```mermaid
sequenceDiagram
    autonumber
    actor C as Cliente
    participant F as Frontend (React)
    participant A as API (/api NestJS)
    participant D as Banco (TiDB / Prisma)

    C->>F: Finaliza pedido no carrinho
    F->>A: POST /api/orders (com token)
    A->>D: Cria pedido e itens
    D-->>A: Pedido salvo
    A-->>F: 201 Created (dados do pedido)
    F-->>C: Mostra confirmação do pedido

    C->>F: Solicita cancelamento do pedido
    F->>A: PATCH /api/orders/:id/cancel (com token)
    A->>D: Atualiza status para cancelado
    D-->>A: Status atualizado
    A-->>F: 200 OK
    F-->>C: Exibe pedido cancelado