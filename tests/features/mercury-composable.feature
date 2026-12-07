Feature: Mercury Composable Event-over-HTTP integration
  As an orchestration engine or peer service
  I want to invoke OrderFlow functions via POST /api/event
  So that business capabilities remain decoupled and composable

  Scenario: Create and retrieve a product over Mercury Event-over-HTTP
    When I invoke Mercury route "products.create" with payload:
      | name           | description        | price | sku          | stock |
      | Studio Headset | Closed-back studio | 129   | HEADSET-MC-1 | 8     |
    Then the Mercury reply status should be 200
    And the Mercury reply body should have sku "HEADSET-MC-1"
    When I invoke Mercury route "products.get" for the created Mercury product
    Then the Mercury reply status should be 200
    And the Mercury reply body should have sku "HEADSET-MC-1"

  Scenario: Receive Mercury 404 error envelope for missing product
    When I invoke Mercury route "products.get" with header id "non-existent-id"
    Then the Mercury reply status should be 404
    And the Mercury reply body should contain "Product not found"
