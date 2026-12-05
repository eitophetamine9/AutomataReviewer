import { renderTopicBarHtml } from '../data/topics';
import type { TopicId } from '../types/common';
import { mountCfgView } from './CfgView';
import { mountConversionsClosureView } from './ConversionsClosureView';
import { mountPdaView } from './PdaView';
import { mountRegexDfaNfaView } from './RegexDfaNfaView';
import { mountRgView } from './RgView';
import { mountTmReviewerView } from './TmReviewerView';

export function mountReviewersHubView(
  container: HTMLElement,
  activeTopic: TopicId,
  onSelectTopic: (topic: TopicId) => void,
  onSwitchSection: (section: 'playground' | 'quiz') => void
): void {
  const render = () => {
    container.innerHTML = `
      <div class="space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <span class="mono text-[11px] font-semibold uppercase tracking-wider text-cyanx">Notes &amp; Reviewers</span>
            <h1 class="text-xl sm:text-2xl font-bold text-ink tracking-tight">Study Notes, Playbooks &amp; Worked Examples</h1>
          </div>
          <div class="flex items-center gap-1.5 text-xs font-mono shrink-0">
            <button id="rev-go-pg" class="btn-press px-3 py-1.5 rounded-full bg-surface border border-border hover:border-cyanx text-cyanx">Open Playground &rarr;</button>
            <button id="rev-go-quiz" class="btn-press px-3 py-1.5 rounded-full bg-surface border border-border hover:border-mint text-mint">Topic Quiz &amp; Test &rarr;</button>
          </div>
        </div>
        ${renderTopicBarHtml(activeTopic, 'data-rev-topic')}
        <div id="rev-hub-body"></div>
      </div>
    `;

    container.querySelectorAll<HTMLButtonElement>('[data-rev-topic]').forEach(btn =>
      btn.addEventListener('click', () => {
        onSelectTopic(btn.dataset.revTopic as TopicId);
      })
    );
    document.getElementById('rev-go-pg')?.addEventListener('click', () => onSwitchSection('playground'));
    document.getElementById('rev-go-quiz')?.addEventListener('click', () => onSwitchSection('quiz'));

    const body = document.getElementById('rev-hub-body')!;
    if (activeTopic === 'fa') mountRegexDfaNfaView(body);
    else if (activeTopic === 'rg') mountRgView(body);
    else if (activeTopic === 'cfg') mountCfgView(body);
    else if (activeTopic === 'pda') mountPdaView(body);
    else if (activeTopic === 'tm') mountTmReviewerView(body);
    else mountConversionsClosureView(body);
  };

  render();
}
