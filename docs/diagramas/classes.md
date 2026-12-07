# Diagrama de Classes / Domínio — Solar Move

```mermaid
classDiagram
    class Category {
        +id
        +name
    }
    class Product {
        +id
        +name
        +price
        +categoryId
    }
    class User {
        +id
        +email
        +role
    }
    class Order {
        +id
        +userId
        +status
        +total
    }
    class OrderItem {
        +id
        +orderId
        +productId
        +quantity
    }
    class ApiRequest {
        +baseUrl
        +request()
    }

    Category "1" --> "*" Product
    User "1" --> "*" Order
    Order "1" --> "*" OrderItem
    Product "1" --> "*" OrderItem
    ApiRequest ..> Product
    ApiRequest ..> Order