Feature: Product inventory API powered by Mercury Composable
  As a store operator
  I want to manage products through the OrderFlow API
  So that inventory can be listed, created, updated, and deleted

  Scenario: Create, fetch, update, and delete a product
    When I create a product with:
      | name               | description             | price | sku         | stock |
      | Wireless Mouse     | Ergonomic optical mouse | 39.99 | MOUSE-BDD-1 | 15    |
    Then the HTTP response status should be 201
    And the product response should contain sku "MOUSE-BDD-1" and stock 15
    When I list all products
    Then the HTTP response status should be 200
    And the product list should include sku "MOUSE-BDD-1"
    When I update the created product stock to 22
    Then the HTTP response status should be 200
    And the product response should contain sku "MOUSE-BDD-1" and stock 22
    When I delete the created product
    Then the HTTP response status should be 200
    When I fetch the created product by id
    Then the HTTP response status should be 404

  Scenario: Reject duplicate product SKU with conflict
    Given a product exists with:
      | name          | description       | price | sku         | stock |
      | USB-C Cable   | Braided 2m cable  | 14.5  | CABLE-BDD-1 | 50    |
    When I create a product with:
      | name          | description       | price | sku         | stock |
      | USB-C Cable 2 | Duplicate SKU     | 19.0  | CABLE-BDD-1 | 10    |
    Then the HTTP response status should be 409
