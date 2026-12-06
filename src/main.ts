import './styles/main.css';
import { closeAuditModal, openAuditModal } from './components/AuditModal';
import { mountLandingView } from './components/LandingView';
import { mountPlaygroundHubView } from './components/PlaygroundHubView';
import { mountPracticeArenaView } from './components/PracticeArenaView';
import { mountReviewersHubView } from './components/ReviewersHubView';
import { TM_MACHINES } from './data/tmMachines';
import { TOPICS_META } from './data/topics';
import type { TopicId, TopTabId } from './types/common';
import { escapeHtml } from './utils/dom';
import { scrollPageTop } from './utils/motion';

const NAV_ITEMS: { id: TopTabId; short: string; label: string }[] = [
  { id: 'home', short: 'Select a Topic', label: 'Select a Topic' },
  { id: 'reviewers', short: 'Notes / Reviewers', label: 'Notes & Reviewers (All Topics)' },
  { id: 'playground', short: 'Playground', label: 'Interactive Playgrounds (All Topics)' },
  { id: 'quiz', short: 'Quiz & Tests', label: 'Quiz & Construction Tests (All Topics)' }
];

let activeTab: TopTabId = 'home';
let activeTopic: TopicId = 'fa';
let quizTopic: TopicId | 'all' = 'fa';
let drawerOpen = false;

function selectTab(tab: TopTabId): void {
  activeTab = tab;
  drawerOpen = false;
  renderShell();
  scrollPageTop();
}

function openTopicInSection(tab: Exclude<TopTabId, 'home'>, topic: TopicId): void {
  activeTab = tab;
  activeTopic = topic;
  quizTopic = topic;
  drawerOpen = false;
  renderShell();
  scrollPageTop();
}

function selectTopicInCurrentSection(topic: TopicId | 'all'): void {
  if (topic === 'all') {
    quizTopic = 'all';
  } else {
    activeTopic = topic;
    quizTopic = topic;
  }
  mountActiveTab();
  updateCrumb();
}

function updateCrumb(): void {
  const crumbTopic = document.getElementById('crumb-topic-title');
  const crumbStat = document.getElementById('crumb-topic-stat');
  if (!crumbTopic || !crumbStat) return;
  const effectiveTopic = activeTab === 'quiz' ? quizTopic : activeTopic;
  if (effectiveTopic === 'all') {
    crumbTopic.textContent = 'All Topics Exam';
    crumbStat.textContent = '30 Exam Questions';
    return;
  }
  const meta = TOPICS_META.find(t => t.id === effectiveTopic);
  if (!meta) return;
  crumbTopic.textContent = `${meta.num} · ${meta.title}`;
  crumbStat.textContent =
    activeTab === 'reviewers'
      ? meta.reviewerStat
      : activeTab === 'playground'
        ? meta.playgroundStat
        : meta.quizStat;
}

function renderShell(): void {
  const app = document.getElementById('app');
  if (!app) return;
  const currentNav = NAV_ITEMS.find(n => n.id === activeTab);

  app.innerHTML = `
    <header class="sticky top-0 z-40 bg-bg/85 backdrop-blur-md border-b border-border transition-colors duration-200">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        <!-- Brand Wordmark -->
        <button id="brand-home-btn" class="btn-press flex items-center gap-2.5 text-left group">
          <span class="text-base sm:text-lg font-extrabold tracking-tight text-ink">
            AutoMata <span class="font-medium text-muted group-hover:text-ink transition-colors">Reviewer</span><span class="text-cyanx">.</span>
          </span>
        </button>

        <!-- Desktop Minimalist Section Nav -->
        <nav class="hidden lg:flex items-center gap-1.5" role="tablist" aria-label="Main navigation">
          ${NAV_ITEMS.map(item => {
            const active = item.id === activeTab;
            return `
              <button data-top-tab="${item.id}" class="btn-press px-3.5 py-1.5 rounded-full text-xs font-medium transition-all ${
                active
                  ? 'bg-invertbg text-invertink font-semibold shadow-sm'
                  : 'text-muted hover:text-ink hover:bg-surface2'
              }">${escapeHtml(item.short)}</button>`;
          }).join('')}
        </nav>

        <!-- Right Actions -->
        <div class="flex items-center gap-2">
          <button id="open-audit-btn" class="hidden sm:inline-flex btn-press items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-mint/10 hover:bg-mint/20 border border-mint/40 text-mint mono text-xs font-semibold">
            <span>&#10003;</span>
            <span>Audit ${TM_MACHINES.length} TMs</span>
          </button>

          <button id="open-drawer-btn" aria-label="Open Navigation Menu" class="lg:hidden btn-press inline-flex items-center gap-1.5 px-3 h-9 rounded-full bg-surface border border-border hover:border-ink/40 text-xs font-semibold text-ink">
            <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" d="M4 7h16M4 12h16M4 17h16"/></svg>
            <span class="hidden xs:inline">Menu</span>
          </button>
        </div>
      </div>

      ${
        activeTab !== 'home' && currentNav
          ? `
        <div class="border-t border-border/70 bg-surface/75">
          <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex items-center justify-between gap-2 text-xs">
            <div class="flex items-center gap-2 min-w-0">
              <button id="crumb-home-btn" class="btn-press text-muted hover:text-ink font-medium shrink-0">&larr; Select a Topic</button>
              <span class="text-subtle">/</span>
              <span class="mono text-cyanx font-semibold shrink-0">${escapeHtml(currentNav.short)}</span>
              <span class="text-subtle">/</span>
              <span id="crumb-topic-title" class="font-semibold text-ink truncate"></span>
            </div>
            <span id="crumb-topic-stat" class="hidden sm:inline mono text-[11px] text-muted shrink-0"></span>
          </div>
        </div>`
          : ''
      }
    </header>

    <main id="main-content" class="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 view-enter"></main>

    <footer class="border-t border-border py-6 mt-auto bg-bg/70 backdrop-blur-sm">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-muted mono">
        <span>AutoMata Reviewer · CIT-U College of Computer Studies</span>
        <span>Lewis &amp; Papadimitriou Notation · Empty = <strong class="text-ink">e</strong></span>
      </div>
    </footer>

    <!-- Mobile / Tablet Navigation Drawer -->
    <div id="nav-drawer-backdrop" class="fixed inset-0 z-50 ${drawerOpen ? '' : 'hidden'} bg-black/50 backdrop-blur-sm flex justify-end">
      <aside class="w-80 max-w-[88vw] h-full bg-bg border-l border-border p-5 flex flex-col justify-between overflow-y-auto shadow-2xl">
        <div class="space-y-5">
          <div class="flex items-center justify-between border-b border-border pb-3">
            <span class="text-sm font-bold text-ink">Navigate Sections</span>
            <button id="close-drawer-btn" class="btn-press w-9 h-9 rounded-full bg-surface border border-border flex items-center justify-center text-ink text-sm">&times;</button>
          </div>

          <div class="space-y-1.5">
            ${NAV_ITEMS.map(item => {
              const active = item.id === activeTab;
              return `
                <button data-drawer-tab="${item.id}" class="btn-press w-full text-left px-3.5 py-3 rounded-xl text-sm font-medium border flex items-center justify-between transition ${
                  active
                    ? 'bg-invertbg text-invertink border-invertbg font-semibold'
                    : 'bg-surface text-ink border-border hover:border-ink/40'
                }">
                  <span>${escapeHtml(item.label)}</span>
                  <span class="mono text-xs opacity-70">${active ? '●' : '→'}</span>
                </button>`;
            }).join('')}
          </div>
        </div>

        <div class="pt-4 border-t border-border space-y-2">
          <button id="drawer-audit-btn" class="btn-press w-full py-2.5 rounded-xl bg-mint/15 border border-mint/40 text-mint mono text-xs font-semibold">
            &#10003; Audit All ${TM_MACHINES.length} Turing Machines
          </button>
        </div>
      </aside>
    </div>

    <!-- Automated Audit Modal -->
    <div id="audit-modal" class="fixed inset-0 z-50 hidden bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div class="bg-bg border border-border rounded-2xl max-w-4xl w-full max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
        <div class="px-5 py-3.5 border-b border-border flex items-center justify-between gap-3">
          <div>
            <h3 class="text-base font-bold text-ink font-mono">${TM_MACHINES.length}-Machine Automated Exam Verifier</h3>
            <p class="text-xs text-muted">Runs every preset test case across all ${TM_MACHINES.length} Turing Machines and checks Expected Output + Leftmost Output Rule.</p>
          </div>
          <button id="close-audit-btn" class="btn-press px-3 py-1.5 rounded-full bg-surface2 border border-border text-ink text-xs font-mono">Close</button>
        </div>
        <div id="audit-summary" class="px-5 py-2.5 bg-surface border-b border-border text-xs font-mono"></div>
        <div id="audit-results" class="p-4 overflow-y-auto space-y-2 text-xs font-mono"></div>
      </div>
    </div>

    <div id="toast" class="fixed bottom-5 right-5 z-50 hidden px-4 py-2.5 rounded-xl bg-invertbg text-invertink text-xs font-mono shadow-xl"></div>
  `;

  document.getElementById('brand-home-btn')?.addEventListener('click', () => selectTab('home'));
  document.getElementById('crumb-home-btn')?.addEventListener('click', () => selectTab('home'));
  document.getElementById('open-audit-btn')?.addEventListener('click', openAuditModal);
  document.getElementById('close-audit-btn')?.addEventListener('click', closeAuditModal);

  document.getElementById('open-drawer-btn')?.addEventListener('click', () => {
    drawerOpen = true;
    renderShell();
  });
  document.getElementById('close-drawer-btn')?.addEventListener('click', () => {
    drawerOpen = false;
    renderShell();
  });
  document.getElementById('nav-drawer-backdrop')?.addEventListener('click', e => {
    if (e.target === e.currentTarget) {
      drawerOpen = false;
      renderShell();
    }
  });
  document.getElementById('drawer-audit-btn')?.addEventListener('click', () => {
    drawerOpen = false;
    renderShell();
    openAuditModal();
  });

  app.querySelectorAll<HTMLButtonElement>('[data-top-tab]').forEach(btn => {
    btn.addEventListener('click', () => selectTab(btn.dataset.topTab as TopTabId));
  });
  app.querySelectorAll<HTMLButtonElement>('[data-drawer-tab]').forEach(btn => {
    btn.addEventListener('click', () => selectTab(btn.dataset.drawerTab as TopTabId));
  });

  mountActiveTab();
  updateCrumb();
}

function mountActiveTab(): void {
  const main = document.getElementById('main-content');
  if (!main) return;
  if (activeTab === 'home') {
    mountLandingView(main, openTopicInSection, openAuditModal);
  } else if (activeTab === 'reviewers') {
    mountReviewersHubView(
      main,
      activeTopic,
      t => selectTopicInCurrentSection(t),
      sec => selectTab(sec)
    );
  } else if (activeTab === 'playground') {
    mountPlaygroundHubView(
      main,
      activeTopic,
      t => selectTopicInCurrentSection(t),
      sec => selectTab(sec)
    );
  } else {
    mountPracticeArenaView(
      main,
      quizTopic,
      t => selectTopicInCurrentSection(t),
      sec => selectTab(sec)
    );
  }
}

window.addEventListener('DOMContentLoaded', renderShell);
