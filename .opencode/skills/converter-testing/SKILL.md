---
name: converter-testing
description: Use when touching text conversion, exceptions, DOCX or XLSX processing. Requires tests before and after the change.
---
Use the built-in Node runner (node --test); add no dependencies for it.

## Cases
- Cyrillic <-> current Latin <-> new Latin.
- All apostrophe variants for o' and g'; tutuq belgisi stays.
- Upper, lower and Title case (SH, Sh, sh).
- s'h (Is'hoq) must not become ş.
- URL, email, phone and code stay unchanged.
- Cyrillic rules for е, э, ц, ъ, ь, ю, я.
- DOCX: a letter pair split across w:r runs; headers, footers, footnotes, tables; styles preserved.
- XLSX: formulas, sheet names, cross-sheet references and styles preserved.
- Broken, empty and over-20MB files show a clear error and do not use up the PRO limit.

A fixed bug gets a test first. Never change an expected value just to make a test pass.
If the correct spelling rule is unclear, ask me.
