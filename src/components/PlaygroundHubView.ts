import { renderTopicBarHtml } from '../data/topics';
import type { TopicId } from '../types/common';
import { mountConversionsPlaygroundView } from './ConversionsPlaygroundView';
import { mountFaPlaygroundView } from './FaPlaygroundView';
import { mountGrammarPlaygroundView } from './GrammarPlaygroundView';
import { mountPdaPlaygroundView } from './PdaPlaygroundView';
import { mountTmPlaygroundView } from './TmPlaygroundView';

export function mountPlaygroundHubView(
  container: HTMLElement,
  activeTopic: TopicId,
  onSelectTopic: (topic: TopicId) => void,
  onSwitchSection: (section: 'reviewers' | 'quiz') => void
): void {
  const render = () => {
    container.innerHTML = `
      <div class="space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <span class="mono text-[11px] font-semibold uppercase tracking-wider text-mint">Interactive Playgrounds</span>
            <h1 class="text-xl sm:text-2xl font-bold text-ink tracking-tight">Build, Edit &amp; Simulate Across All Topics</h1>
          </div>
          <div class="flex items-center gap-1.5 text-xs font-mono shrink-0">
            <button id="pg-go-rev" class="btn-press px-3 py-1.5 rounded-full bg-surface border border-border hover:border-ink/40 text-muted hover:text-ink">&larr; Review Notes</button>
            <button id="pg-go-quiz" class="btn-press px-3 py-1.5 rounded-full bg-surface border border-border hover:border-mint text-mint">Quiz &amp; Test &rarr;</button>
          </div>
        </div>
        ${renderTopicBarHtml(activeTopic, 'data-pg-topic')}
        <div id="pg-hub-body"></div>
      </div>
    `;

    container.querySelectorAll<HTMLButtonElement>('[data-pg-topic]').forEach(btn =>
      btn.addEventListener('click', () => {
        onSelectTopic(btn.dataset.pgTopic as TopicId);
      })
    );
    document.getElementById('pg-go-rev')?.addEventListener('click', () => onSwitchSection('reviewers'));
    document.getElementById('pg-go-quiz')?.addEventListener('click', () => onSwitchSection('quiz'));

    const body = document.getElementById('pg-hub-body')!;
    if (activeTopic === 'fa') mountFaPlaygroundView(body);
    else if (activeTopic === 'rg') mountGrammarPlaygroundView(body, 'rg');
    else if (activeTopic === 'cfg') mountGrammarPlaygroundView(body, 'cfg');
    else if (activeTopic === 'pda') mountPdaPlaygroundView(body);
    else if (activeTopic === 'tm') mountTmPlaygroundView(body);
    else mountConversionsPlaygroundView(body);
  };

  render();
}
