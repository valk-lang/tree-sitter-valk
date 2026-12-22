# tree-sitter-valk

[Tree-sitter](https://tree-sitter.github.io/) grammar and highlight/locals/indents queries for the [Valk](https://valk-lang.dev) programming language (0.12).

## Usage

```bash
npx tree-sitter-cli generate
npx tree-sitter-cli test
npx tree-sitter-cli parse path/to/file.valk
```

## Queries

- `queries/highlights.scm` — syntax highlighting for Neovim, Zed, Helix, and GitHub Linguist
- `queries/locals.scm` — local scope & binding tracking
- `queries/indents.scm` — automatic indentation rules
