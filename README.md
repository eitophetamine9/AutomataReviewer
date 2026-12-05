# AutoMata Reviewer

Interactive Theory of Computation and Automata study workspace using Lewis & Papadimitriou and CS313 notation (`e` = empty string).

[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Vite](https://img.shields.io/badge/Vite-5.4-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vitejs.dev/)
[![Vercel](https://img.shields.io/badge/Deployed_on-Vercel-000000?style=flat-square&logo=vercel&logoColor=white)](https://automata-reviewer.vercel.app)

**Live Deployment:** https://automata-reviewer.vercel.app

---

## How It Works

Select any of the 6 topics from **Select a Topic**, then switch seamlessly between three study modes while keeping your active topic selected:

1. **Notes / Reviewers**
   - **Regex, DFA & NFA:** Thompson-NFA live regex tester, `q0–qn` deterministic finite automata with trap and product patterns, and whiteboard-style NFAs supporting `e`-branching and multi-character edge labels (such as `aa`, `bb`, `aba`).
   - **Regular Grammars:** Right-linear construction rules (`A -> wB | w`), valid vs. non-regular checks, and 12 worked derivation examples.
   - **CFG Construction:** 5-pattern construction playbook with 15 step-by-step derivation examples.
   - **PDA Construction:** Lewis & Papadimitriou stack machines accepting by empty input, empty stack, and state in `F`, with 13 animated LIFO trace examples.
   - **Turing Machines:** 46 verified CS313 macro Turing machines with tape simulation, Leftmost Output Rule verification, and an automated 46-machine audit modal.
   - **Conversions & Closure:** Reference formulas and traces for `RG -> NFA`, `DFA -> RG`, `NFA -> DFA`, `CFG -> PDA`, and closure properties.

2. **Playground**
   - **FA Graph Studio:** Interactive `q0–qn` DFA completeness checker, whiteboard NFA canvas with `Move / Edit` and `Connect` tools, and a Regex sandbox.
   - **RG & CFG Workbenches:** Custom production editors with right-linear validation, derivation search, and batch string testing.
   - **PDA Workbench:** Guided transition builder, LIFO stack stepper, and batch verification.
   - **TM Playground:** Enlarged zoomable macro node-graph canvas (`Move / Edit`, `Connect`, `+ / - / Reset` zoom, Ctrl+Scroll), custom reusable function builder, DSL toggle, and test suite runner.
   - **Conversions Workbench:** Live interactive `DFA -> RG`, `RG -> NFA`, and `CFG -> PDA` converters with test simulation.

3. **Quiz & Tests**
   - Per-topic multiple-choice quizzes (5 questions per topic, plus a 30-question **All Topics Quiz**) and hands-on construction graders for Regex, DFA (`q0–qn`), NFA, RG, CFG, PDA (including trace table completion), Macro TMs, and Conversions.

---

## Build Locally

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Type-check and build for production (outputs to dist/)
npm run build

# Preview the production build locally
npm run preview
```
