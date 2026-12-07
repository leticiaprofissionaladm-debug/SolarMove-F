# Diagrama Entidade-Relacionamento (DER) — Solar Move

```mermaid
erDiagram
    CATEGORIES ||--o{ PRODUCTS : contains
    USERS ||--o{ ORDERS : places
    ORDERS ||--|{ ORDER_ITEMS : includes
    PRODUCTS ||--o{ ORDER_ITEMS : referenced_in

    CATEGORIES {
        string id PK
        string name
    }
    PRODUCTS {
        string id PK
        string category_id FK
        string name
        decimal price
    }
    USERS {
        string id PK
        string email
        string role
    }
    ORDERS {
        string id PK
        string user_id FK
        string status
        decimal total
    }
    ORDER_ITEMS {
        string id PK
        string order_id FK
        string product_id FK
        int quantity
    }