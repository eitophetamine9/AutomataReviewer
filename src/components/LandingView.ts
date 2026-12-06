import { QUIZ_QUESTIONS } from '../data/practiceData';
import { TM_MACHINES } from '../data/tmMachines';
import { TOPICS_META } from '../data/topics';
import type { TopicId, TopTabId } from '../types/common';
import { escapeHtml } from '../utils/dom';
import { initScrollReveals, smoothScrollToId } from '../utils/motion';

export function mountLandingView(
  container: HTMLElement,
  onOpenTopic: (tab: Exclude<TopTabId, 'home'>, topic: TopicId) => void,
  onOpenAudit: () => void
): void {
  container.innerHTML = `
    <div class="space-y-20 sm:space-y-28 pb-12">
      <!-- Screen 1: Minimalist Editorial Hero -->
      <section data-enter class="pt-4 sm:pt-10 lg:pt-14 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        <div class="lg:col-span-6 space-y-6">
          <div class="space-y-3">
            <h1 class="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-ink leading-[1.05]">
              AutoMata<br class="hidden sm:inline" />
              <span class="text-muted font-semibold">Reviewer.</span>
            </h1>
            <p class="text-base sm:text-lg text-muted max-w-xl leading-relaxed">
              Less visual noise. More attention on what matters — step through notes &amp; reviewers, interactive playgrounds, and construction tests for every Theory of Computation topic.
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-3 pt-1">
            <button id="hero-explore-btn" class="btn-press inline-flex items-center gap-2 px-5 py-3 rounded-full bg-invertbg text-invertink text-xs sm:text-sm font-semibold shadow-sm hover:opacity-90">
              <span>Select a Topic</span>
              <span aria-hidden="true">↓</span>
            </button>
            <button id="hero-pg-btn" class="btn-press inline-flex items-center gap-2 px-5 py-3 rounded-full bg-surface border border-border text-cyanx text-xs sm:text-sm font-semibold hover:border-cyanx/50">
              <span>Playgrounds</span>
              <span aria-hidden="true">→</span>
            </button>
            <button id="hero-practice-btn" class="btn-press inline-flex items-center gap-2 px-5 py-3 rounded-full bg-surface border border-border text-ink text-xs sm:text-sm font-semibold hover:border-ink/40">
              <span>Quiz &amp; Tests</span>
              <span aria-hidden="true">→</span>
            </button>
          </div>

          <!-- Minimalist Metrics Strip -->
          <div class="grid grid-cols-3 gap-4 pt-6 border-t border-border max-w-md">
            <div>
              <div class="text-2xl sm:text-3xl font-bold tracking-tight text-ink">${TM_MACHINES.length}</div>
              <div class="text-[11px] mono text-muted mt-0.5">Turing Machines</div>
            </div>
            <div>
              <div class="text-2xl sm:text-3xl font-bold tracking-tight text-ink">6</div>
              <div class="text-[11px] mono text-muted mt-0.5">Topic Playgrounds</div>
            </div>
            <div>
              <div class="text-2xl sm:text-3xl font-bold tracking-tight text-ink">${QUIZ_QUESTIONS.length}</div>
              <div class="text-[11px] mono text-muted mt-0.5">Exam Questions</div>
            </div>
          </div>
        </div>

        <!-- Right: Clean Minimalist UI Preview Frame -->
        <div class="lg:col-span-6">
          <div class="rounded-2xl border border-border bg-surface p-4 sm:p-6 shadow-sm space-y-4">
            <div class="flex items-center justify-between border-b border-border pb-3">
              <div class="flex items-center gap-1.5">
                <span class="w-2.5 h-2.5 rounded-full bg-rosex/70"></span>
                <span class="w-2.5 h-2.5 rounded-full bg-amberx/70"></span>
                <span class="w-2.5 h-2.5 rounded-full bg-mint/70"></span>
              </div>
              <span class="mono text-[11px] text-muted">Live Notation · empty = e</span>
            </div>

            <!-- Preview: Automata Hierarchy Pipeline -->
            <div class="space-y-3">
              <div class="p-3.5 rounded-xl bg-bg border border-border space-y-2">
                <div class="flex items-center justify-between text-[11px] mono">
                  <span class="text-cyanx font-semibold">01 · Regex / DFA (q0–qn) / NFA</span>
                  <span class="text-mint font-semibold">Accepted ✓</span>
                </div>
                <div class="mono text-xs text-ink flex flex-wrap items-center gap-1.5">
                  <span class="px-2 py-0.5 rounded bg-surface2 border border-border">q0</span>
                  <span class="text-muted">—aa→</span>
                  <span class="px-2 py-0.5 rounded bg-mint/15 border border-mint/40 text-mint font-bold">((q1))</span>
                  <span class="text-muted">loop a,b</span>
                </div>
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div class="p-3.5 rounded-xl bg-bg border border-border space-y-1.5">
                  <div class="text-[11px] mono text-amberx font-semibold">CFG &amp; PDA Stack</div>
                  <div class="mono text-xs text-ink">S → aSb | e</div>
                  <div class="text-[11px] text-muted">Input=e · Stack=e · q∈F</div>
                </div>
                <div class="p-3.5 rounded-xl bg-bg border border-border space-y-1.5">
                  <div class="text-[11px] mono text-purplex font-semibold">CS313 Macro TM</div>
                  <div class="mono text-xs text-ink">#aabbcc# → #Y#</div>
                  <div class="text-[11px] text-muted">Leftmost Rule Verified</div>
                </div>
              </div>
            </div>

            <div class="pt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] mono text-muted">
              <span>NOTES · PLAYGROUND · QUIZ &amp; CONSTRUCTION</span>
              <button id="hero-audit-btn" class="btn-press text-mint hover:underline font-semibold">Run ${TM_MACHINES.length}-TM Audit →</button>
            </div>
          </div>
        </div>
      </section>

      <!-- Screen 2: Topic Selector Grid -->
      <section id="topics" class="scroll-mt-24 space-y-8">
        <div data-reveal class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border pb-6">
          <div class="space-y-2">
            <div class="flex items-center gap-3">
              <span class="mono text-xs font-semibold text-cyanx">02</span>
              <span class="h-px w-8 bg-border"></span>
              <span class="mono text-[11px] uppercase tracking-[0.18em] text-muted">Chomsky Hierarchy</span>
            </div>
            <h2 class="text-2xl sm:text-3xl font-bold tracking-tight text-ink">
              Select a Topic
            </h2>
          </div>
          <p class="text-xs sm:text-sm text-muted max-w-md">
            Every topic is sectioned into <strong class="text-ink">Notes / Reviewers</strong>, <strong class="text-cyanx">Interactive Playground</strong>, and <strong class="text-mint">Quiz &amp; Construction Test</strong>.
          </p>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          ${TOPICS_META.map(
            (card, idx) => `
            <div
              data-reveal
              data-reveal-delay="${idx * 45}"
              class="card-hover p-5 rounded-2xl bg-surface border border-border hover:border-ink/40 flex flex-col justify-between gap-5 min-h-[220px]">
              <button data-topic-open="${card.id}" class="text-left space-y-3 group w-full">
                <div class="flex items-center justify-between">
                  <span class="mono text-xs font-semibold text-muted group-hover:text-cyanx transition-colors">${escapeHtml(card.num)}</span>
                  <span class="mono text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-bg border border-border text-muted">${escapeHtml(card.eyebrow)}</span>
                </div>
                <div class="space-y-1.5">
                  <h3 class="text-base font-bold text-ink tracking-tight group-hover:text-cyanx transition-colors">${escapeHtml(card.title)}</h3>
                  <p class="text-xs text-muted leading-relaxed">${escapeHtml(card.desc)}</p>
                </div>
              </button>
              <div class="pt-3 border-t border-border/80 flex flex-wrap items-center gap-1.5 text-[11px] mono">
                <button data-topic-mode="reviewers" data-topic-id="${card.id}" class="btn-press flex-1 px-2.5 py-1.5 rounded-lg bg-bg hover:bg-surface2 border border-border text-ink font-medium text-center" title="${escapeHtml(card.reviewerStat)}">Notes</button>
                <button data-topic-mode="playground" data-topic-id="${card.id}" class="btn-press flex-1 px-2.5 py-1.5 rounded-lg bg-bg hover:bg-cyanx/10 border border-border hover:border-cyanx/50 text-cyanx font-medium text-center" title="${escapeHtml(card.playgroundStat)}">Playground</button>
                <button data-topic-mode="quiz" data-topic-id="${card.id}" class="btn-press flex-1 px-2.5 py-1.5 rounded-lg bg-bg hover:bg-mint/10 border border-border hover:border-mint/50 text-mint font-medium text-center" title="${escapeHtml(card.quizStat)}">Quiz / Test</button>
              </div>
            </div>`
          ).join('')}
        </div>
      </section>
    </div>
  `;

  initScrollReveals(container);

  document.getElementById('hero-explore-btn')?.addEventListener('click', () => {
    smoothScrollToId('topics');
  });
  document.getElementById('hero-pg-btn')?.addEventListener('click', () => {
    onOpenTopic('playground', 'fa');
  });
  document.getElementById('hero-practice-btn')?.addEventListener('click', () => {
    onOpenTopic('quiz', 'fa');
  });
  document.getElementById('hero-audit-btn')?.addEventListener('click', onOpenAudit);

  container.querySelectorAll<HTMLButtonElement>('[data-topic-open]').forEach(btn => {
    btn.addEventListener('click', () => {
      onOpenTopic('reviewers', btn.dataset.topicOpen as TopicId);
    });
  });

  container.querySelectorAll<HTMLButtonElement>('[data-topic-mode]').forEach(btn => {
    btn.addEventListener('click', () => {
      onOpenTopic(
        btn.dataset.topicMode as Exclude<TopTabId, 'home'>,
        btn.dataset.topicId as TopicId
      );
    });
  });
}
