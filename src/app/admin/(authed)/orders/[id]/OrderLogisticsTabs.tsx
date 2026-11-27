"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";

type TabId = "tracking" | "courier" | "activity";
const TAB_ORDER: readonly TabId[] = ["tracking", "courier", "activity"];

type Props = {
  summaryStrip: ReactNode;
  trackingTab: ReactNode;
  courierTab: ReactNode;
  activityTab: ReactNode;
  scanCount?: number;
  activityCount: number;
  hasOpenException?: boolean;
  courierNeedsAttention?: boolean;
  hasBouncedNotif?: boolean;
};

export function OrderLogisticsTabs({
  summaryStrip,
  trackingTab,
  courierTab,
  activityTab,
  scanCount = 0,
  activityCount,
  hasOpenException = false,
  courierNeedsAttention = false,
  hasBouncedNotif = false,
}: Props) {
  const baseId = useId();
  const [activeTab, setActiveTab] = useState<TabId>("tracking");
  const panelsContainerRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Record<TabId, HTMLButtonElement | null>>({
    tracking: null,
    courier: null,
    activity: null,
  });
  const panelRefs = useRef<Record<TabId, HTMLDivElement | null>>({
    tracking: null,
    courier: null,
    activity: null,
  });

  const tabs: Array<{
    id: TabId;
    label: string;
    count?: number;
    dotTone?: "warn" | "neg";
  }> = [
    {
      id: "tracking",
      label: "Live Tracking",
      count: scanCount > 0 ? scanCount : undefined,
      dotTone: hasOpenException ? "warn" : undefined,
    },
    {
      id: "courier",
      label: "Courier & Cost",
      dotTone: courierNeedsAttention ? "warn" : undefined,
    },
    {
      id: "activity",
      label: "Activity & Emails",
      count: activityCount,
      dotTone: hasBouncedNotif ? "neg" : undefined,
    },
  ];

  // Upgrade inactive panels from SSR boolean `hidden` to `hidden="until-found"`
  // so browser Find-in-Page (Ctrl+F) can match content inside inactive tabs.
  useEffect(() => {
    for (const id of TAB_ORDER) {
      const el = panelRefs.current[id];
      if (!el) continue;
      if (id === activeTab) {
        el.removeAttribute("hidden");
      } else {
        el.setAttribute("hidden", "until-found");
      }
    }
  }, [activeTab]);

  // Sync tab selection when browser Find-in-Page reveals a hidden="until-found" panel.
  useEffect(() => {
    const container = panelsContainerRef.current;
    if (!container) return;

    function handleBeforeMatch(ev: Event) {
      const target = ev.target as HTMLElement | null;
      const panel = target?.closest<HTMLElement>("[data-tab-panel]");
      const matchedTab = panel?.dataset.tabPanel as TabId | undefined;
      if (!matchedTab) return;
      setActiveTab(matchedTab);
      tabRefs.current[matchedTab]?.scrollIntoView({
        block: "nearest",
        inline: "nearest",
      });
    }

    container.addEventListener("beforematch", handleBeforeMatch);
    return () => container.removeEventListener("beforematch", handleBeforeMatch);
  }, []);

  function selectTab(next: TabId, focus = false) {
    setActiveTab(next);
    const btn = tabRefs.current[next];
    if (btn) {
      if (focus) btn.focus();
      btn.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
  }

  function handleKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const idx = TAB_ORDER.indexOf(activeTab);
    if (idx === -1) return;

    let nextIdx: number | null = null;
    if (e.key === "ArrowRight") nextIdx = (idx + 1) % TAB_ORDER.length;
    else if (e.key === "ArrowLeft") nextIdx = (idx - 1 + TAB_ORDER.length) % TAB_ORDER.length;
    else if (e.key === "Home") nextIdx = 0;
    else if (e.key === "End") nextIdx = TAB_ORDER.length - 1;

    if (nextIdx !== null) {
      e.preventDefault();
      selectTab(TAB_ORDER[nextIdx], true);
    }
  }

  const panelMap: Record<TabId, ReactNode> = {
    tracking: trackingTab,
    courier: courierTab,
    activity: activityTab,
  };

  return (
    <section className="overflow-clip rounded-xl border border-admin-line bg-white">
      {/* Top Summary Strip */}
      <div className="border-b border-admin-line px-4 py-3.5 sm:px-5">
        {summaryStrip}
      </div>

      {/* Single-row scrollable tablist with non-color underline shape indicator */}
      <div
        role="tablist"
        aria-label="Shipping, courier cost, and order activity"
        onKeyDown={handleKeyDown}
        className="flex overflow-x-auto no-scrollbar border-b border-admin-line bg-admin-subtle/45 px-4 sm:px-5 gap-1"
      >
        {tabs.map((t) => {
          const selected = activeTab === t.id;
          return (
            <button
              key={t.id}
              ref={(el) => {
                tabRefs.current[t.id] = el;
              }}
              id={`${baseId}-tab-${t.id}`}
              type="button"
              role="tab"
              aria-selected={selected}
              tabIndex={selected ? 0 : -1}
              onClick={() => selectTab(t.id)}
              className={cn(
                "relative flex-none inline-flex items-center gap-1.5 px-3 py-2.5 text-xs font-medium transition-colors cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-ink",
                "text-admin-muted hover:text-brand-ink",
                "aria-selected:text-brand-ink aria-selected:after:content-[''] aria-selected:after:absolute aria-selected:after:inset-x-0 aria-selected:after:bottom-0 aria-selected:after:border-b-2 aria-selected:after:border-brand-ink",
              )}
            >
              {t.dotTone && (
                <span
                  aria-hidden
                  className={cn(
                    "h-1.5 w-1.5 rounded-full shrink-0",
                    t.dotTone === "neg" ? "bg-tone-neg" : "bg-tone-warn",
                  )}
                />
              )}
              <span>{t.label}</span>
              {t.count !== undefined && (
                <span className="rounded-full bg-admin-line/70 px-1.5 py-0.5 font-mono text-[10px] leading-none text-brand-ink-soft tabular-nums">
                  {t.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab panels: no gap, padding, border, or background on [hidden="until-found"] elements */}
      <div ref={panelsContainerRef}>
        {TAB_ORDER.map((tabId) => {
          const selected = activeTab === tabId;
          return (
            <div
              key={tabId}
              ref={(el) => {
                panelRefs.current[tabId] = el;
              }}
              id={`${baseId}-panel-${tabId}`}
              role="tabpanel"
              aria-labelledby={`${baseId}-tab-${tabId}`}
              data-tab-panel={tabId}
              tabIndex={selected ? 0 : undefined}
              hidden={!selected}
            >
              <div className="p-4 sm:p-5">{panelMap[tabId]}</div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
