Feature: Claude-parity artifact blocks
  Session output that is clearer as a page — especially PR walkthroughs with
  annotated diffs — compiles to validated blocks. Source stays untrusted data.

  Scenario: Annotated diff walkthrough
    When a Kage uses the diff block
    Then each file shows its path and status
    And each hunk keeps context, add, delete and meta lines with line numbers
    And annotations attach to their 1-based hunk line with info, warning or danger severity
    And self-closing markup and hostile text remain literal text
    And an empty diff renders its empty message rather than a broken figure

  Scenario: Live motion preview
    When a Kage binds slider state to a motion-preview block
    Then changing a curve value replays the eased motion immediately
    And the preview exposes the current cubic-bezier() value as text
    And a replay control is keyboard operable
    And prefers-reduced-motion leaves the dot at rest instead of autoplaying

  Scenario: Copy prompt text back to the session
    When a Kage binds prompt-ready text to a copy block
    Then the control copies the current bound text on activation
    And the exact text remains visible and focusable if the clipboard write is refused
    And the copied state is announced without relying on colour alone
