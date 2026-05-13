#!/usr/bin/env node

'use strict';

/**
 * sla-precision-check — NFR-01 enforcement.
 *
 * NFR-01: SLA timer arithmetic uses fixed-point or integer minutes — never
 * floating-point. This hook blocks Edit/Write tool calls that introduce
 * `float`, `double`, `Float`, `Double`, or `BigDecimal` into Java files
 * that are part of the SLA subsystem.
 *
 * Activation: post-edit/write of files whose path contains `/sla/` or whose
 * basename contains "sla" (case-insensitive) and ends in `.java`.
 *
 * Exit codes (Claude Code convention):
 *   0 = pass (allow the tool call)
 *   2 = block (reject with the message printed to stdout)
 */

const fs = require('fs');
const path = require('path');

const FORBIDDEN_TOKENS = ['float', 'double', 'Float', 'Double', 'BigDecimal'];
const FORBIDDEN_REGEX = new RegExp('\\b(' + FORBIDDEN_TOKENS.join('|') + ')\\b');

function isSlaScopedJavaFile(filePath) {
  if (!filePath) return false;
  const normalized = filePath.replace(/\\/g, '/');
  if (!/\.java$/i.test(normalized)) return false;
  if (/\/sla\//i.test(normalized)) return true;
  const base = path.basename(normalized).toLowerCase();
  return base.includes('sla');
}

function extractContent(input) {
  const ti = (input && input.tool_input) || {};
  if (typeof ti.new_string === 'string') return ti.new_string;
  if (typeof ti.content === 'string') return ti.content;
  if (typeof ti.file_path === 'string') {
    try {
      return fs.readFileSync(ti.file_path, 'utf8');
    } catch (_) {
      return '';
    }
  }
  return '';
}

function stripInlineComment(line) {
  // Crude single-line comment strip: remove anything after `//`.
  // Does not handle `//` inside string literals — those are rare in Java
  // SLA code; false positives are easier to fix than false negatives here.
  const idx = line.indexOf('//');
  return idx === -1 ? line : line.slice(0, idx);
}

function findViolations(content) {
  const violations = [];
  const lines = content.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const scanned = stripInlineComment(lines[i]);
    const match = scanned.match(FORBIDDEN_REGEX);
    if (match) {
      violations.push({
        lineNumber: i + 1,
        token: match[1],
        lineText: lines[i].trim(),
      });
    }
  }
  return violations;
}

try {
  // Read stdin via fd 0 — works on Windows + macOS + Linux.
  // (`/dev/stdin` path is POSIX-only; Claude Code may pipe via fd directly.)
  const raw = fs.readFileSync(0, 'utf8');
  const input = JSON.parse(raw);
  const filePath = input && input.tool_input && input.tool_input.file_path;

  if (!isSlaScopedJavaFile(filePath)) {
    process.exit(0);
  }

  const content = extractContent(input);
  if (!content) {
    process.exit(0);
  }

  const violations = findViolations(content);
  if (violations.length === 0) {
    process.exit(0);
  }

  let message = '';
  for (const v of violations) {
    message += `BLOCKED: SLA precision violation in ${filePath}:${v.lineNumber} — '${v.token}' is not allowed.\n`;
    message += `  Line: ${v.lineText}\n`;
  }
  message +=
    '\nFix: NFR-01 requires SLA arithmetic to use integer minutes only.\n' +
    "     Use 'int', 'long', 'Integer', 'Long', or 'java.time.Duration'.\n" +
    "     If you genuinely need a non-integer SLA value, that's a spec change — discuss before code change.\n";
  process.stdout.write(message);
  process.exit(2);
} catch (_) {
  // Silent exit on any error — stderr output triggers a "hook error" in
  // Claude Code, and a crashing hook should never silently block.
  process.exit(0);
}
