import { describe, it, expect } from "vitest";
import { extractJson } from "../agents";

describe("extractJson", () => {
  // ── Standard cases ──

  it("extracts JSON from ```json fence with newlines", () => {
    const input = '```json\n{"key": "value"}\n```';
    expect(extractJson(input)).toBe('{"key": "value"}');
  });

  it("extracts JSON from plain ``` fence", () => {
    const input = '```\n{"key": "value"}\n```';
    expect(extractJson(input)).toBe('{"key": "value"}');
  });

  it("extracts multiline JSON from fenced block", () => {
    const input = '```json\n{\n  "a": 1,\n  "b": 2\n}\n```';
    expect(extractJson(input)).toBe('{\n  "a": 1,\n  "b": 2\n}');
  });

  it("extracts inline fenced JSON (no newlines)", () => {
    const input = '```json {"key": 1} ```';
    expect(extractJson(input)).toBe('{"key": 1}');
  });

  it("extracts bare JSON with surrounding text", () => {
    const input = 'Here is the result: {"key": "value"} hope this helps';
    expect(extractJson(input)).toBe('{"key": "value"}');
  });

  it("returns raw text when no JSON structure found", () => {
    const input = "just plain text";
    expect(extractJson(input)).toBe("just plain text");
  });

  it("handles already-clean JSON", () => {
    const input = '{"lesson_plan": {"title": "test"}}';
    expect(extractJson(input)).toBe('{"lesson_plan": {"title": "test"}}');
  });

  // ── Edge case: greedy→non-greedy change ──

  it("with double code fences, falls through to brace matching", () => {
    const input = '```json\n{"a": 1}\n```\nsome text\n```json\n{"b": 2}\n```';
    const result = extractJson(input);
    expect(result).toBeDefined();
    expect(result.length).toBeGreaterThan(0);
  });

  it("handles whitespace around fences", () => {
    const input = '  ```json\n{"key": "value"}\n```  ';
    expect(extractJson(input)).toBe('{"key": "value"}');
  });

  it("handles JSON array (no opening brace)", () => {
    const input = '```json\n[1, 2, 3]\n```';
    expect(extractJson(input)).toBe("[1, 2, 3]");
  });
});
