---
title: "rst2shell: TeX Injection Through the Contents Title in Docutils"
description: "Docutils copies the title of a contents directive into a LaTeX command without escaping it. A crafted title can add its own TeX commands."
pubDatetime: 2026-12-30T00:00:00Z
tags:
  - cve
  - tex-injection
  - python
---

| CVE          | Requested from VulnCheck, not assigned yet                                         |
| ------------ | ---------------------------------------------------------------------------------- |
| **Product**  | [Docutils](https://docutils.sourceforge.io/), LaTeX and XeTeX writers               |
| **Weakness** | [CWE-94](https://cwe.mitre.org/data/definitions/94.html), code injection            |
| **Affected** | Through 0.23.2, and the development code at `2cfdc3fa4`                             |
| **Fixed in** | No fixed release when this was written                                             |

## TL;DR

Docutils turns reStructuredText into LaTeX. It escapes special characters in text, but it misses one place: the title of a `.. contents::` directive, where it becomes a PDF bookmark. A crafted title can close the bookmark command and add its own TeX commands. This works even with `raw_enabled` and `file_insertion_enabled` turned off.

It matters if you build PDFs from reStructuredText written by people you do not trust, using the Docutils `latex` or `xetex` writer.

## The missing escape

This is in `LaTeXTranslator.visit_contents()` in `docutils/writers/latex2e/__init__.py`:

```python
self.out.append('\\pdfbookmark[%d]{%s}{%s}\n' %
                (self.section_level+1,
                 node.next_node().astext(),
                 node.get('ids', ['contents'])[0]))
```

`astext()` returns the raw title. A few lines later, the same method passes the same title through `self.encode()` before it uses it for `\contentsname`. The bookmark line does not.

## A harmless example

The extra command here only prints a word to the LaTeX log.

```python
from docutils.core import publish_string

rst = r"""
.. contents:: A}{B}\\typeout{INJECTED}{

Section
=======

Text.
"""
tex = publish_string(rst, writer_name="latex", settings_overrides={
    "raw_enabled": False, "file_insertion_enabled": False, "output_encoding": "unicode"})
print([line for line in tex.splitlines() if line.startswith(r"\pdfbookmark")])
```

On 0.23.2 the output contains a complete `\typeout` command, outside the bookmark:

```text
\pdfbookmark[1]{A}{B}\typeout{INJECTED}{}{a-b-typeout-injected}
```

## What an attacker can do

I tested with Docutils 0.23.2 and pdfTeX from TeX Live 2026, on my own machine.

| Build                                   | Result                                                  |
| --------------------------------------- | ------------------------------------------------------- |
| Default `pdflatex`                      | A local file's text appeared in the PDF                 |
| Default `pdflatex`                      | A new file was written in the build folder              |
| Default `pdflatex`                      | A system command did **not** run                        |
| `pdflatex -shell-escape`                | A system command ran                                    |

`-shell-escape` is off by default. Some builds turn it on for packages that call other programs.

## What is not affected

- The default contents title is safe. The attacker must be able to set their own.
- Since 0.17.1 at the latest, documents that use the `memoir` class skip this line.
- Sphinx has its own LaTeX writer, which does not contain this code.
- The HTML writers do not use this code.

## The fix

One call is missing:

```python
self.encode(node.next_node().astext()),
```

With this change, the title is treated as plain text, and none of the attacks above worked any more. It also repairs ordinary titles that contain `#`, which make LaTeX report an error today.

## Until there is a release

- Make the one-line change yourself, or refuse custom titles on `.. contents::` in untrusted input.
- Never use `-shell-escape` for untrusted documents.
- Build in a container that holds no private files. Setting `openin_any=p` did not stop the file read in my test, so do not rely on it.

## Related

This is the third bug of this kind in the same writer. The earlier two were in image addresses ([CVE-2026-144963](https://www.cve.org/CVERecord?id=CVE-2026-144963)) and link addresses ([CVE-2026-159622](https://www.cve.org/CVERecord?id=CVE-2026-159622)). Their fixes do not touch this line.

## Timeline

- 2026-12-25: reported by email to the maintainers and to VulnCheck. One maintainer copy bounced.
- 2026-12-30: VulnCheck confirmed the report and agreed to public disclosure.
- 2026-12-30: this post, and a second message to the maintainers with the fix.

Reported by [DarkLycn1976](https://github.com/DarkLycn1976) and [cybrium](https://github.com/cybrium).
