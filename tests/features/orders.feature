Feature: Orders, delivery, and return workflow powered by Mercury Composable
  As a store operator
  I want to place orders, track deliveries, and process returns
  So that inventory stock adjusts automatically across the lifecycle

  Scenario: Complete order delivery and return flow restores product stock
    Given a product exists with:
      | name               | description         | price | sku          | stock |
      | Mechanical Keycap  | PBT keycap set      | 50    | KEYCAP-ORD-1 | 10    |
    When I place an order for that product:
      | customerName | deliveryAddress   | quantity |
      | Alice Smith  | 10 High St, Cork  | 3        |
    Then the HTTP response status should be 201
    And the order response should have status "PLACED" and totalAmount 150
    When I fetch the created product by id
    Then the HTTP response status should be 200
    And the product response should contain sku "KEYCAP-ORD-1" and stock 7
    When I transition the order status to "SHIPPED"
    Then the HTTP response status should be 200
    And the order response should have status "SHIPPED"
    When I transition the order status to "DELIVERED"
    Then the HTTP response status should be 200
    And the order response should have status "DELIVERED"
    When I request a return for the order with reason "Wrong color"
    Then the HTTP response status should be 200
    And the order response should have status "RETURN_REQUESTED"
    When I transition the order status to "RETURNED"
    Then the HTTP response status should be 200
    And the order response should have status "RETURNED"
    When I fetch the created product by id
    Then the HTTP response status should be 200
    And the product response should contain sku "KEYCAP-ORD-1" and stock 10

  Scenario: Reject order when requested quantity exceeds available stock
    Given a product exists with:
      | name           | description     | price | sku          | stock |
      | Webcam Mount   | Desk clamp      | 25    | MOUNT-ORD-1  | 2     |
    When I place an order for that product:
      | customerName | deliveryAddress | quantity |
      | Bob Jones    | 22 Oak Ave      | 5        |
    Then the HTTP response status should be 409

  Scenario: Reject invalid direct transition from PLACED to RETURNED
    Given a product exists with:
      | name           | description     | price | sku          | stock |
      | USB Hub        | 4-port USB hub  | 30    | HUB-ORD-1    | 6     |
    When I place an order for that product:
      | customerName | deliveryAddress | quantity |
      | Carol Lee    | 55 Elm Rd       | 1        |
    Then the HTTP response status should be 201
    When I transition the order status to "RETURNED"
    Then the HTTP response status should be 400

  Scenario: Create and ship an order via Mercury Event-over-HTTP
    Given a product exists with:
      | name           | description     | price | sku          | stock |
      | Desk Mat       | Felt desk mat   | 40    | MAT-MC-1     | 5     |
    When I invoke Mercury route "orders.create" for that product:
      | customerName | deliveryAddress | quantity |
      | Dana Fox     | 9 Maple Way     | 2        |
    Then the Mercury reply status should be 200
    And the Mercury order reply should have status "PLACED" and totalAmount 80
    When I invoke Mercury route "orders.update_status" for the created Mercury order to "SHIPPED"
    Then the Mercury reply status should be 200
    And the Mercury order reply should have status "SHIPPED"
