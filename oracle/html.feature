Feature: The html block carries no script or other active content
  Scenario: Plain markup renders as plain elements
    Given an html block whose markup uses allowlisted elements, attributes, links and inline styles
    When it is validated and rendered in any installed system
    Then validation reports no findings
    And the renderer builds React elements from the sanitized tree, never parsing markup with the browser
    And the wrapper contains layout and paint, so nothing paints outside the block

  Scenario Outline: Hostile markup fails validation and renders inert
    Given an html block whose markup holds <payload>
    When the document is validated
    Then validation reports an html-removed error and the write is refused
    And a version stored before the rule renders with the payload removed and a quiet notice
    Examples:
      | payload                                                        |
      | a script element in any casing                                 |
      | an on* handler attribute                                       |
      | a javascript:, vbscript:, data: or http: link, however encoded  |
      | svg, math, iframe, object, embed, base, meta, link or style     |
      | a form, input or button                                        |
      | an inline style with url(), expression() or position           |

  Scenario: Benign clean-ups warn and keep the text
    Given an html block with an h1, an unknown element or an unknown class
    When the document is validated
    Then it is valid with an html-cleaned warning for each clean-up

  Scenario Outline: Computed markup is refused before evaluation
    Given an html block in any type spelling whose markup comes from <source>
    And the document state holds a reader's email
    When the document is validated, described, exported or rendered
    Then the whole document is refused before anything is evaluated
    And no output, request or error carries the reader's email
    Examples:
      | source                                   |
      | an expression in props                   |
      | an expression in props.x for a system    |
      | bind                                     |
      | a composition input                      |

  Scenario: Remote images reveal only the author's URL
    Given an html block with an https image whose host holds a cookie
    When a reader's browser renders it, including through redirects
    Then the request carries no cookie and no referrer
    And the host receives exactly the author's URL

  Scenario: A sanitizer flaw found later refuses affected pins
    Given a version pinned to a design-system build listed as having an html flaw
    When any surface renders, previews or exports it
    Then it is refused instead of rendered, and its pinned bundle is not loaded
    And migrate_kage with apply writes a new version on the current build, under current validation and claims
