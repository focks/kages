Feature: Whole-Kage presentations
  Scenario: Slides remain an ordinary versioned block graph
    Given a kind slides document with a slides root and ordered slide frame children
    And a slide containing a chart, a diagram and a passive image
    Then validation, generation, describe and every adapter preserve the kind and block ids
    And disjoint slide edits merge while a claim on the slides root governs reordering
  Scenario: Presenting and printing
    Then keyboard and click navigation clamp at both ends
    And trusted Present enters fullscreen and Escape leaves it
    And only presenter view contains speaker notes, current and inert next slides, and a timer
    And a 16:9 slide fits desktop and phone without sideways document scroll
    And printing produces one landscape page per slide without speaker notes
  Scenario: Compatibility and limits
    Then heading-only title and section slides are valid
    And malformed frames, dynamic placement and more than sixty slides are rejected
    And dense content receives a visual-fit warning
    And page Kages and the legacy deck block keep their original behavior
