'use client';

import { useId, type ReactNode } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { ChevronRight, PanelLeftClose, PanelLeftOpen, Settings } from 'kubai-icons-react/line';
import type { Catalog } from '@/lib/catalog';
import { growthLabel, learningStats, streak, weekStart, type Profile, type Snapshot } from '@/lib/learning';
import { Avatar, Blossom } from './brand';
import { GrowthIcon } from './garden-motion';
import { navGroups, pageLink } from './navigation';
import { cn, Progress } from './ui/primitives';

type NavGroup = (typeof navGroups)[number];
type NavIcon = NavGroup['items'][number]['icon'];

export type BotanicalState = 'active' | 'inactive' | 'completed' | 'important';

const PETAL_ANGLES = [0, 72, 144, 216, 288] as const;

function botanicalEncouragement(progress: number, streakDays: number) {
  if (progress <= 0) return 'Plant your first session today';
  if (progress < 25) return streakDays > 1 ? `${streakDays}-day roots taking hold` : 'First tender roots settling in';
  if (progress < 55) return 'Fresh buds warming along the bough';
  if (progress < 85) return 'Soft blossoms opening one by one';
  return 'Your study canopy is in full bloom';
}

/**
 * Single delicate vertical cherry blossom branch resting gently behind the navigation links
 * at low opacity so labels and icons stay effortless to scan.
 */
export function SakuraBranch({ collapsed = false }: { collapsed?: boolean }) {
  const uid = useId().replace(/:/g, '');
  const trunkGradId = `sakuraTrunk-${uid}`;

  if (collapsed) {
    return (
      <div className="sakura-branch-spine sakura-branch-spine-collapsed" aria-hidden="true">
        <svg className="sakura-branch-trunk" viewBox="0 0 24 100" preserveAspectRatio="none">
          <defs>
            <linearGradient id={trunkGradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#D7A0B4" stopOpacity="0.4" />
              <stop offset="50%" stopColor="#A87A8B" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#D7A0B4" stopOpacity="0.3" />
            </linearGradient>
          </defs>
          <path
            d="M12 2 C10.8 25, 13.4 48, 11.7 72 C11 84, 12.4 92, 12 98"
            fill="none"
            stroke={`url(#${trunkGradId})`}
            strokeWidth="1.2"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </div>
    );
  }

  return (
    <div className="sakura-branch-spine" aria-hidden="true">
      <svg className="sakura-branch-trunk" viewBox="0 0 36 100" preserveAspectRatio="none">
        <defs>
          <linearGradient id={trunkGradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#D7A0B4" stopOpacity="0.55" />
            <stop offset="45%" stopColor="#9E7384" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#D7A0B4" stopOpacity="0.4" />
          </linearGradient>
        </defs>
        <path
          d="M14 2 C16.4 15, 10.6 28, 13.2 42 C15.8 55, 18.2 68, 13.6 82 C11.8 89, 13 94, 14.2 98"
          fill="none"
          stroke={`url(#${trunkGradId})`}
          strokeWidth="1.35"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>

      {/* Sparse subtle botanical accents behind nav edge */}
      <svg className="sakura-sprig sakura-sprig-upper" viewBox="0 0 28 24" width="24" height="22">
        <path d="M8 19 C11 14, 16 10, 21 8" fill="none" stroke="#B68B9B" strokeWidth="0.95" strokeLinecap="round" />
        <ellipse cx="21.5" cy="7.8" rx="1.9" ry="2.8" transform="rotate(42 21.5 7.8)" fill="#E9A7BE" stroke="#A83D61" strokeWidth="0.6" />
      </svg>

      <svg className="sakura-sprig sakura-sprig-lower" viewBox="0 0 28 24" width="24" height="22">
        <path d="M10 6 C12 12, 16 16, 21 18" fill="none" stroke="#B68B9B" strokeWidth="0.95" strokeLinecap="round" />
        <path d="M14 13 C18 11.5, 22 12.8, 24 16 C20 17, 16 15.8, 14 13 Z" fill="#91AD91" fillOpacity="0.85" stroke="#6E8F6E" strokeWidth="0.55" />
      </svg>
    </div>
  );
}

/**
 * Botanical navigation indicator:
 * - active: prominent blooming 5-petal Sakura flower
 * - completed: subtle calm leaf marker
 * - important: subtle closed Sakura bud marker
 */
export function SakuraMarker({
  state,
  size = 20,
}: {
  state: BotanicalState;
  size?: number;
}) {
  const prefersReduced = useReducedMotion();
  const activeGradId = `sakuraActivePetal-${useId().replace(/:/g, '')}`;

  if (state === 'completed') {
    return (
      <span className="sakura-marker sakura-marker-completed" aria-hidden="true">
        <svg viewBox="0 0 20 20" width={size} height={size}>
          <path
            d="M4.5 15.5 C5.8 9.6, 10 5.4, 16 4.5 C15.2 10.5, 11.2 14.6, 4.5 15.5 Z"
            fill="#91AD91"
            fillOpacity="0.86"
            stroke="#5D7D5F"
            strokeWidth="1.05"
            strokeLinejoin="round"
          />
          <path d="M3.5 16.5 L14 6.5" fill="none" stroke="#F4FAF4" strokeWidth="0.9" strokeLinecap="round" />
        </svg>
      </span>
    );
  }

  if (state === 'important') {
    return (
      <span className="sakura-marker sakura-marker-important" aria-hidden="true">
        <svg viewBox="0 0 20 20" width={size} height={size}>
          <path
            d="M10 15.5 C7.6 14.9, 6.4 13.4, 6.6 11.5 C8.2 12, 9.5 13.4, 10 15.5 Z"
            fill="#91AD91"
            stroke="#658565"
            strokeWidth="0.6"
          />
          <path
            d="M10 15.5 C12.4 14.9, 13.6 13.4, 13.4 11.5 C11.8 12, 10.5 13.4, 10 15.5 Z"
            fill="#91AD91"
            stroke="#658565"
            strokeWidth="0.6"
          />
          <path
            d="M10 3.6 C12.6 6.4, 13.2 10.5, 10 14.2 C6.8 10.5, 7.4 6.4, 10 3.6 Z"
            fill="#E9A7BE"
            stroke="#A83D61"
            strokeWidth="0.95"
            strokeLinejoin="round"
          />
        </svg>
      </span>
    );
  }

  if (state === 'active') {
    return (
      <motion.span
        className="sakura-marker sakura-marker-active"
        aria-hidden="true"
        initial={prefersReduced ? false : { scale: 0.78, rotate: -18 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ duration: prefersReduced ? 0 : 0.3, ease: [0.22, 1, 0.36, 1] }}
      >
        <svg viewBox="0 0 24 24" width={size} height={size}>
          <defs>
            <radialGradient id={activeGradId} cx="50%" cy="78%" r="76%">
              <stop offset="0%" stopColor="#A83D61" />
              <stop offset="50%" stopColor="#D76E93" />
              <stop offset="100%" stopColor="#F6CEDC" />
            </radialGradient>
          </defs>
          <g transform="translate(12, 12)">
            {PETAL_ANGLES.map((deg) => (
              <path
                key={deg}
                d="M0 0 C-3.4 -3.6, -4.1 -8, -1.1 -9.4 L0 -7.5 L1.1 -9.4 C4.1 -8, 3.4 -3.6, 0 0 Z"
                transform={`rotate(${deg})`}
                fill={`url(#${activeGradId})`}
                stroke="#A83D61"
                strokeWidth="0.72"
                strokeLinejoin="round"
              />
            ))}
            <circle cx="0" cy="-2.8" r="0.6" fill="#FFF7F9" />
            <circle cx="2.7" cy="-0.9" r="0.6" fill="#FFF7F9" />
            <circle cx="1.7" cy="2.3" r="0.6" fill="#FFF7F9" />
            <circle cx="-1.7" cy="2.3" r="0.6" fill="#FFF7F9" />
            <circle cx="-2.7" cy="-0.9" r="0.6" fill="#FFF7F9" />
            <circle cx="0" cy="0" r="2.05" fill="#FFF6F8" stroke="#A83D61" strokeWidth="0.85" />
          </g>
        </svg>
      </motion.span>
    );
  }

  return null;
}

/**
 * Navigation item row:
 * - Active page: prominent blooming Sakura flower + soft pink pill + burgundy text.
 * - Inactive page: clean single existing icon + muted label + subtle right marker only when completed/due.
 */
export function BotanicalNavItem({
  href,
  label,
  icon: Icon,
  active,
  state,
  collapsed = false,
  badgeText,
}: {
  href: string;
  label: string;
  icon: NavIcon;
  active: boolean;
  state: BotanicalState;
  collapsed?: boolean;
  badgeText?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        'botanical-nav-item',
        active && 'is-active',
        state === 'completed' && 'is-completed',
        state === 'important' && 'is-important',
        collapsed && 'is-collapsed',
      )}
      aria-current={active ? 'page' : undefined}
      aria-label={collapsed ? label : undefined}
      title={collapsed ? label : undefined}
    >
      <span className="botanical-leading-slot" aria-hidden="true">
        {active ? (
          <SakuraMarker state="active" size={21} />
        ) : (
          <Icon size={17} strokeWidth={1.7} className="botanical-workspace-icon" />
        )}
      </span>

      {!collapsed && (
        <span className="botanical-item-body">
          <span className="botanical-item-label">{label}</span>
          {badgeText ? (
            <span className="botanical-item-badge">
              <SakuraMarker state="important" size={12} />
              <span>{badgeText}</span>
            </span>
          ) : (
            !active &&
            state === 'completed' && (
              <span className="botanical-trailing-marker" title="Completed progress">
                <SakuraMarker state="completed" size={13} />
              </span>
            )
          )}
        </span>
      )}

      {collapsed && (
        <span className="botanical-tooltip" role="tooltip">
          {label}
          {badgeText ? ` (${badgeText})` : ''}
        </span>
      )}
    </Link>
  );
}

/**
 * Editorial navigation section grouping (`YOUR SPACE`, `GROW TOGETHER`, `PERSONAL`).
 */
export function NavigationGroup({
  label,
  collapsed = false,
  children,
}: {
  label: string;
  collapsed?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="botanical-nav-group" role="group" aria-label={label}>
      {collapsed ? (
        <>
          <span className="sr-only">{label}</span>
          <span className="botanical-group-divider" aria-hidden="true" />
        </>
      ) : (
        <p className="botanical-group-title">{label}</p>
      )}
      <div className="botanical-group-items">{children}</div>
    </div>
  );
}

/**
 * Fixed bottom sidebar area separating the Learning Garden widget from the compact Profile row.
 */
export function LearningGardenWidget({
  progress,
  streakDays,
  profile,
  preview,
  collapsed = false,
}: {
  progress: number;
  streakDays: number;
  profile: Profile;
  preview: boolean;
  collapsed?: boolean;
}) {
  const safeProgress = Math.max(0, Math.min(100, Math.round(progress)));
  const stage = growthLabel(safeProgress);
  const message = botanicalEncouragement(safeProgress, streakDays);
  const displayName = profile.display_name?.trim() || (preview ? 'Guest Garden' : 'Learner');
  const settingsHref = pageLink('settings', preview);

  if (collapsed) {
    return (
      <div className="sakura-sidebar-footer is-collapsed">
        <Link
          href={pageLink('roadmap', preview)}
          className="garden-card garden-card-collapsed"
          title={`Learning Garden: ${safeProgress}% (${stage})`}
          aria-label={`Learning Garden: ${safeProgress}% (${stage})`}
        >
          <span className="garden-sprout-pill">
            <GrowthIcon value={safeProgress} />
          </span>
          <strong className="garden-pct-badge">{safeProgress}%</strong>
          <Progress label="Overall learning growth" value={safeProgress} className="garden-progress-bar" />
        </Link>

        <Link
          href={settingsHref}
          className="sidebar-profile-card sidebar-profile-collapsed"
          title={`${displayName} · Account & Settings`}
          aria-label={`${displayName} · Account & Settings`}
        >
          <Avatar name={displayName} url={profile.avatar_url} size="small" />
        </Link>
      </div>
    );
  }

  return (
    <div className="sakura-sidebar-footer">
      <Link href={pageLink('roadmap', preview)} className="garden-card">
        <div className="garden-progress-head">
          <span className="garden-sprout-title">
            <span className="garden-sprout-pill">
              <GrowthIcon value={safeProgress} />
            </span>
            <span>Learning Garden</span>
          </span>
          <strong className="garden-pct-badge">{safeProgress}%</strong>
        </div>
        <Progress label="Overall learning growth" value={safeProgress} className="garden-progress-bar" />
        <p className="garden-encouragement">{message}</p>
      </Link>

      <Link
        href={settingsHref}
        className="sidebar-profile-card"
        aria-label={`Account settings for ${displayName}`}
      >
        <Avatar name={displayName} url={profile.avatar_url} size="small" />
        <span className="sidebar-profile-meta">
          <strong>{displayName}</strong>
          <small>{preview ? 'Guest preview · Settings' : `${stage} · Account settings`}</small>
        </span>
        <span className="sidebar-profile-action" aria-hidden="true">
          <Settings size={14} strokeWidth={1.7} />
          <ChevronRight size={13} strokeWidth={1.75} />
        </span>
      </Link>
    </div>
  );
}

function resolveNavBotanicalState(
  slug: string,
  section: string,
  snapshot: Snapshot,
  growth: number,
  weekMinutes: number,
  coursesCompleted: number,
  pendingRevisions: number,
  completedRevisions: number,
): { state: BotanicalState; badgeText?: string } {
  if (section === slug) {
    return {
      state: 'active',
      badgeText: slug === 'revision' && pendingRevisions > 0 ? `${pendingRevisions} due` : undefined,
    };
  }

  const completedProjects = snapshot.projects.filter(
    (project) => project.status.trim().toLowerCase() === 'completed',
  ).length;
  const topicsCount = snapshot.topics.length;
  const tasksCount = snapshot.tasks.length;
  const weeklyTargetMinutes = snapshot.profile.weekly_minutes > 0 ? snapshot.profile.weekly_minutes : 180;

  let isCompleted = false;
  let isImportant = false;
  let badgeText: string | undefined;

  switch (slug) {
    case 'dashboard':
      isCompleted = growth >= 80;
      break;
    case 'roadmap':
      isCompleted = topicsCount > 0 && tasksCount > 0;
      isImportant = topicsCount === 0;
      break;
    case 'courses':
      isCompleted = coursesCompleted > 0;
      break;
    case 'planner':
      isCompleted =
        snapshot.goals.length > 0 && weekMinutes >= Math.max(60, Math.round(weeklyTargetMinutes * 0.5));
      break;
    case 'revision':
      isCompleted = completedRevisions > 0 && pendingRevisions === 0;
      isImportant = pendingRevisions > 0;
      if (pendingRevisions > 0) badgeText = `${pendingRevisions} due`;
      break;
    case 'projects':
      isCompleted = completedProjects > 0;
      break;
    case 'study-together':
      isCompleted = snapshot.partners.length > 0;
      break;
    case 'analytics':
      isCompleted = snapshot.sessions.length >= 5;
      break;
    case 'achievements':
      isCompleted = snapshot.achievements.length > 0;
      break;
    case 'notes':
      isCompleted = snapshot.notes.length > 0;
      break;
    default:
      break;
  }

  if (isCompleted) return { state: 'completed', badgeText };
  if (isImportant) return { state: 'important', badgeText };
  return { state: 'inactive', badgeText };
}

/**
 * Refined frosted glassmorphic Sakura Branch Navigation sidebar.
 */
export function SakuraBranchSidebar({
  section,
  catalog,
  snapshot,
  preview,
  collapsed,
  onToggleCollapse,
}: {
  section: string;
  catalog: Catalog;
  snapshot: Snapshot;
  preview: boolean;
  collapsed: boolean;
  onToggleCollapse: () => void;
}) {
  const stats = learningStats(catalog, snapshot);
  const today = stats.today;
  const streakDays = streak(
    snapshot.sessions.map((item) => item.study_date),
    today,
  );
  const weekStartDay = weekStart(today);
  const weekMinutes = snapshot.sessions
    .filter((item) => item.study_date >= weekStartDay && item.study_date <= today)
    .reduce((sum, item) => sum + item.minutes, 0);
  const doneIds = new Set<string>([
    ...snapshot.topics.map((item) => item.topic_id),
    ...snapshot.tasks.map((item) => item.task_id),
  ]);
  const coursesCompleted = catalog.courses.filter((course) => {
    const items = course.modules.flatMap((mod) => [...mod.topics, ...mod.tasks]);
    return items.length > 0 && items.every((item) => doneIds.has(item.id));
  }).length;
  const pendingRevisions = snapshot.revisions.filter(
    (rev) => rev.completed_at === null && rev.scheduled_for <= today,
  ).length;
  const completedRevisions = snapshot.revisions.filter((rev) => rev.completed_at !== null).length;

  return (
    <aside
      className={cn('sidebar sakura-sidebar', collapsed && 'is-collapsed')}
      aria-label="Primary botanical navigation"
    >
      <div className="sakura-sidebar-glow" aria-hidden="true" />

      <div className="sakura-sidebar-head">
        <Link
          className={cn('sakura-brand', collapsed && 'is-collapsed')}
          href={pageLink('dashboard', preview)}
          aria-label="NeuroBloom home"
          title={collapsed ? 'NeuroBloom — Learn together. Grow forever.' : undefined}
        >
          <span className="sakura-brand-crest">
            <Blossom size={20} />
          </span>
          {!collapsed && (
            <span className="sakura-brand-text">
              <strong>NeuroBloom</strong>
              <small>Learn together. Grow forever.</small>
            </span>
          )}
        </Link>

        <button
          type="button"
          className="sidebar-collapse-btn"
          onClick={onToggleCollapse}
          aria-label={collapsed ? 'Expand navigation sidebar' : 'Collapse navigation sidebar'}
          aria-expanded={!collapsed}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <PanelLeftOpen size={15} strokeWidth={1.7} /> : <PanelLeftClose size={15} strokeWidth={1.7} />}
        </button>
      </div>

      <nav className="sakura-nav-scroll" aria-label="Workspace">
        <div className="sakura-nav-canvas">
          <SakuraBranch collapsed={collapsed} />
          <div className="sakura-nav-groups">
            {(navGroups as NavGroup[]).map((group) => (
              <NavigationGroup key={group.label} label={group.label} collapsed={collapsed}>
                {group.items.map((item) => {
                  const botanical = resolveNavBotanicalState(
                    item.slug,
                    section,
                    snapshot,
                    stats.growth,
                    weekMinutes,
                    coursesCompleted,
                    pendingRevisions,
                    completedRevisions,
                  );
                  return (
                    <BotanicalNavItem
                      key={item.slug}
                      href={pageLink(item.slug, preview)}
                      label={item.label}
                      icon={item.icon}
                      active={section === item.slug}
                      state={botanical.state}
                      collapsed={collapsed}
                      badgeText={botanical.badgeText}
                    />
                  );
                })}
              </NavigationGroup>
            ))}
          </div>
        </div>
      </nav>

      <LearningGardenWidget
        progress={stats.growth}
        streakDays={streakDays}
        profile={snapshot.profile}
        preview={preview}
        collapsed={collapsed}
      />
    </aside>
  );
}
