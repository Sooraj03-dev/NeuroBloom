'use client';

import { useId, useState } from 'react';
import Link from 'next/link';
import {
  Award,
  BookOpen,
  Check,
  ChevronRight,
  Flower2,
  NotebookPen,
  RefreshCw,
  Sparkles,
  Sprout,
  Target,
  Timer,
} from 'lucide-react';
import type { Catalog } from '@/lib/catalog';
import {
  addDays,
  badges,
  dateKey,
  dateLabel,
  hours,
  percent,
  weekPlan,
  type Snapshot,
} from '@/lib/learning';
import { useBrowserState } from './browser-state';
import { GlassCard } from './glass-card';
import { pageLink } from './navigation';
import { Button, Progress } from './ui/primitives';

type StatsSummary = {
  current: (Catalog['courses'][number] & { total: number; done: number }) | undefined;
  module: Catalog['courses'][number]['modules'][number] | undefined;
  next: { id: string; title: string } | undefined;
  today: string;
  week: string;
  studyMinutes: number;
  weekMinutes: number;
  dayStreak: number;
  upcoming: { id: string; title: string; course: Catalog['courses'][number] }[];
};

function localDay(stamp: string, timezone: string) {
  try {
    return dateKey(new Date(stamp), timezone);
  } catch {
    return stamp.slice(0, 10);
  }
}

export function ProgressRing({
  value,
  size = 44,
  strokeWidth = 4.5,
  label,
}: {
  value: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const clamped = Math.min(100, Math.max(0, value));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - clamped / 100);

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className="shrink-0"
    >
      <defs>
        <linearGradient id={`${uid}-ring`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#E9A7BE" />
          <stop offset="100%" stopColor="#A83D61" />
        </linearGradient>
      </defs>
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="rgba(168, 61, 97, 0.14)"
        strokeWidth={strokeWidth}
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke={`url(#${uid}-ring)`}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
        style={{ transition: 'stroke-dashoffset 0.75s cubic-bezier(0.22, 1, 0.36, 1)' }}
      />
    </svg>
  );
}

export function DailyMissionsCard({
  snapshot,
  stats,
  todayMinutes,
  onStartFocus,
}: {
  snapshot: Snapshot;
  stats: StatsSummary;
  todayMinutes: number;
  onStartFocus: () => void;
}) {
  const [checkedMap, setCheckedMap] = useBrowserState<Record<string, boolean>>(
    `missions:${snapshot.profile.id}:${stats.today}`,
    {}
  );

  const tz = snapshot.profile.timezone;
  const focusGoal = Math.min(25, snapshot.profile.daily_minutes);
  const completedItemToday =
    snapshot.topics.some((t) => localDay(t.completed_at, tz) === stats.today) ||
    snapshot.tasks.some((t) => localDay(t.completed_at, tz) === stats.today);
  const revisedToday = snapshot.revisions.some(
    (r) => r.completed_at && localDay(r.completed_at, tz) === stats.today
  );

  const missions = [
    {
      id: 'topic',
      title: stats.next ? `Finish "${stats.next.title}"` : 'Complete 1 learning item',
      detail: completedItemToday ? 'Completed in today’s log' : 'Check off a topic or quiz',
      xp: 25,
      autoDone: completedItemToday,
    },
    {
      id: 'focus',
      title: `Study ${focusGoal} min with focus`,
      detail: `${todayMinutes} of ${focusGoal} min logged today`,
      xp: 35,
      autoDone: todayMinutes >= focusGoal,
    },
    {
      id: 'revise',
      title: 'Review one core concept',
      detail: revisedToday ? 'Revision logged today' : 'Strengthen recall or notes',
      xp: 20,
      autoDone: revisedToday,
    },
  ];

  const completedCount = missions.filter((m) => m.autoDone || !!checkedMap[m.id]).length;
  const earnedXp = missions.reduce(
    (sum, m) => sum + (m.autoDone || checkedMap[m.id] ? m.xp : 0),
    0
  );
  const totalXp = missions.reduce((sum, m) => sum + m.xp, 0);

  return (
    <GlassCard
      variant="highlight"
      className="bento-span-5 bento-tablet-3 flex flex-col justify-between gap-3"
    >
      <div>
        <div className="panel-head">
          <div>
            <h2>Daily missions</h2>
            <p>
              {completedCount} of {missions.length} complete today
            </p>
          </div>
          <span className="bento-pill bento-pill-rose">
            <Sparkles size={13} aria-hidden="true" />
            {earnedXp}/{totalXp} XP
          </span>
        </div>

        <Progress value={percent(completedCount, missions.length)} label="Daily missions progress" />

        <div className="mission-list mt-3">
          {missions.map((mission) => {
            const done = mission.autoDone || !!checkedMap[mission.id];
            return (
              <button
                key={mission.id}
                type="button"
                aria-pressed={done}
                onClick={() =>
                  setCheckedMap((prev) => ({
                    ...prev,
                    [mission.id]: !done,
                  }))
                }
                className={`mission-item ${done ? 'done' : ''}`}
              >
                <span className="mission-check" aria-hidden="true">
                  {done && <Check size={13} strokeWidth={2.5} />}
                </span>
                <span className="mission-copy">
                  <strong>{mission.title}</strong>
                  <small>{mission.detail}</small>
                </span>
                <span className="mission-xp">+{mission.xp} XP</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 pt-1 text-xs text-[#6D5E69]">
        <span>Tap to mark custom progress</span>
        <button type="button" onClick={onStartFocus} className="text-link">
          <Timer size={13} aria-hidden="true" /> Start {focusGoal}m timer
        </button>
      </div>
    </GlassCard>
  );
}

export function AiStudyCoachCard({
  snapshot,
  stats,
  todayMinutes,
  preview,
  onStartFocus,
}: {
  snapshot: Snapshot;
  stats: StatsSummary;
  todayMinutes: number;
  preview: boolean;
  onStartFocus: () => void;
}) {
  const [tipIndex, setTipIndex] = useState(0);
  const pendingRevision = snapshot.revisions.find((r) => !r.completed_at);
  const remainingMinutes = Math.max(0, snapshot.profile.daily_minutes - todayMinutes);
  const nextQuiz = stats.upcoming[0];

  const tips = [
    {
      title: remainingMinutes > 0 ? `${remainingMinutes} min to daily bloom` : 'Daily goal complete',
      body:
        remainingMinutes > 0
          ? `Pair a ${Math.min(25, remainingMinutes)}-minute Pomodoro on ${stats.current?.title ?? 'your current course'} with 2 quick bullet notes.`
          : 'Great momentum today. Summarize one key takeaway in your Notes to lock in long-term retention.',
    },
    {
      title: pendingRevision ? 'Spaced repetition ready' : 'Keep recall sharp',
      body: pendingRevision
        ? `Round ${pendingRevision.round} review is scheduled for ${dateLabel(pendingRevision.scheduled_for)}. Revisit it before moving ahead.`
        : 'Schedule a short weekend revision round on your newest concept to boost recall.',
    },
    {
      title: nextQuiz ? `Check mastery: ${nextQuiz.title}` : 'Project-first practice',
      body: nextQuiz
        ? `Test your understanding in ${nextQuiz.course.title} before starting the next module.`
        : 'Turn a recent concept into a tiny reproducible Python notebook in Project Portfolio.',
    },
  ];

  const activeTip = tips[tipIndex % tips.length];

  return (
    <GlassCard
      variant="lavender"
      className="bento-span-5 bento-tablet-3 glass-aura-lavender flex flex-col justify-between gap-3"
    >
      <div>
        <div className="panel-head">
          <div>
            <span className="bento-pill mb-1.5">
              <Sparkles size={11} aria-hidden="true" /> Smart study guide
            </span>
            <h2>AI study coach</h2>
            <p>Tailored suggestions for today’s flow.</p>
          </div>
          <button
            type="button"
            onClick={() => setTipIndex((i) => (i + 1) % tips.length)}
            className="bento-pill transition-colors hover:bg-white"
            aria-label="Next coaching suggestion"
            title="Cycle study tip"
          >
            <RefreshCw size={12} aria-hidden="true" />
            Next tip
          </button>
        </div>

        <div className="coach-insight">
          <div className="coach-tip-row">
            <span className="tile-icon tone-lavender" aria-hidden="true">
              <Sparkles size={17} />
            </span>
            <div>
              <strong>{activeTip.title}</strong>
              <small>{activeTip.body}</small>
            </div>
          </div>

          <div className="coach-tip-row">
            <span className="tile-icon tone-rose" aria-hidden="true">
              <Target size={17} />
            </span>
            <div>
              <strong>
                {stats.next ? `Next lesson: ${stats.next.title}` : 'Roadmap milestone ready'}
              </strong>
              <small>
                {stats.module ? `Inside ${stats.module.title}` : 'Review your phase goals and projects'}
              </small>
            </div>
          </div>
        </div>
      </div>

      <div className="inline-actions pt-1">
        <Button onClick={onStartFocus} variant="primary" className="min-h-[38px] text-xs">
          <Timer size={14} aria-hidden="true" /> Launch focus session
        </Button>
        <Button asChild variant="outline" className="min-h-[38px] text-xs">
          <Link href={pageLink('revision', preview)}>Revision queue</Link>
        </Button>
      </div>
    </GlassCard>
  );
}

function SakuraHeatGlyph({ minutes, isToday }: { minutes: number; isToday: boolean }) {
  const level = minutes >= 60 ? 3 : minutes >= 30 ? 2 : minutes > 0 ? 1 : 0;
  const fill =
    level === 3
      ? '#A83D61'
      : level === 2
        ? '#E9A7BE'
        : level === 1
          ? '#F6D6E3'
          : 'rgba(255,255,255,0.45)';
  const stroke = level >= 2 ? '#8E2F50' : level === 1 ? '#D996B0' : 'rgba(137,121,133,0.42)';

  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      {[0, 72, 144, 216, 288].map((angle) => (
        <path
          key={angle}
          transform={`translate(12 12) rotate(${angle})`}
          d="M0 -0.8 C-3.2 -3.2 -5.5 -7.5 -3.4 -10 C-2.2 -11.2 -0.8 -10.4 0 -9 C0.8 -10.4 2.2 -11.2 3.4 -10 C5.5 -7.5 3.2 -3.2 0 -0.8 Z"
          fill={fill}
          stroke={stroke}
          strokeWidth={level === 0 ? '0.9' : '0.7'}
        />
      ))}
      <circle
        cx="12"
        cy="12"
        r="2.1"
        fill={level >= 2 ? '#FFF5F8' : isToday ? '#A83D61' : '#DFC4D2'}
      />
    </svg>
  );
}

export function WeeklyActivityCard({
  snapshot,
  stats,
  preview,
}: {
  snapshot: Snapshot;
  stats: StatsSummary;
  preview: boolean;
}) {
  const dailyTotals = new Map<string, number>();
  for (const session of snapshot.sessions) {
    dailyTotals.set(
      session.study_date,
      (dailyTotals.get(session.study_date) ?? 0) + session.minutes
    );
  }

  const startDate = addDays(stats.week, -21);
  const days = Array.from({ length: 28 }, (_, index) => {
    const date = addDays(startDate, index);
    return {
      date,
      minutes: dailyTotals.get(date) ?? 0,
      isToday: date === stats.today,
      dayNum: Number(date.slice(-2)),
    };
  });

  const activeThisWeek = Array.from({ length: 7 }, (_, i) => addDays(stats.week, i)).filter(
    (day) => (dailyTotals.get(day) ?? 0) > 0
  ).length;

  return (
    <GlassCard
      variant="default"
      className="bento-span-8 glass-aura-sakura flex flex-col justify-between gap-3"
    >
      <div>
        <div className="panel-head">
          <div>
            <h2>Weekly activity</h2>
            <p>
              {activeThisWeek}/7 days active this week · {hours(stats.weekMinutes)} this week ·{' '}
              {hours(stats.studyMinutes)} total
            </p>
          </div>
          <Link className="text-link" href={pageLink('planner', preview)}>
            Open planner <ChevronRight size={15} />
          </Link>
        </div>

        <div className="flower-week-header" aria-hidden="true">
          {weekPlan.map((d) => (
            <span key={d.day}>{d.day.slice(0, 3)}</span>
          ))}
        </div>

        <div className="flower-heatmap-grid" role="group" aria-label="28-day sakura study heatmap">
          {days.map((day) => {
            const label = `${dateLabel(day.date)}: ${day.minutes > 0 ? `${day.minutes} min studied` : 'No session'}`;
            return (
              <Link
                key={day.date}
                href={pageLink('analytics', preview)}
                title={label}
                aria-label={label}
                className={`flower-cell ${day.isToday ? 'today' : ''}`}
              >
                <SakuraHeatGlyph minutes={day.minutes} isToday={day.isToday} />
                <small>{day.dayNum}</small>
              </Link>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-[#6D5E69]">
        <span>Each blossom deepens with daily focus minutes</span>
        <span className="inline-flex items-center gap-2">
          <span className="inline-flex items-center gap-1">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#F6D6E3] ring-1 ring-[#D996B0]" />
            &lt;30m
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#E9A7BE]" />
            30m+
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#A83D61]" />
            60m+
          </span>
        </span>
      </div>
    </GlassCard>
  );
}

export function AchievementsCard({
  snapshot,
  preview,
}: {
  snapshot: Snapshot;
  preview: boolean;
}) {
  const unlockedMap = new Map(snapshot.achievements.map((a) => [a.code, a]));
  const unlockedCount = snapshot.achievements.length;

  return (
    <GlassCard
      variant="highlight"
      className="bento-span-7 flex flex-col justify-between gap-3"
    >
      <div>
        <div className="panel-head">
          <div>
            <h2>Achievements</h2>
            <p>
              {unlockedCount} unlocked ·{' '}
              {Math.max(0, badges.length - Math.min(badges.length, unlockedCount))} starter badges
              ahead
            </p>
          </div>
          <Link className="text-link" href={pageLink('achievements', preview)}>
            All badges <ChevronRight size={15} />
          </Link>
        </div>

        <div className="badge-glass-grid">
          {badges.map((badge) => {
            const record = unlockedMap.get(badge.code);
            return (
              <div key={badge.code} className={`badge-glass-tile ${record ? 'earned' : ''}`}>
                <span
                  className={`tile-icon ${record ? 'tone-rose' : 'tone-lavender'}`}
                  aria-hidden="true"
                >
                  {record ? <Flower2 size={17} /> : <Award size={17} />}
                </span>
                <div className="min-w-0">
                  <strong>{badge.title}</strong>
                  <small>{record ? `Earned ${dateLabel(record.earned_at)}` : badge.goal}</small>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <p className="text-xs text-[#6D5E69]">
        Complete courses and consistent study weeks to bloom new milestone badges.
      </p>
    </GlassCard>
  );
}

export function MilestonesCard({
  snapshot,
  stats,
  revisionDone,
  projectsCompleted,
  preview,
}: {
  snapshot: Snapshot;
  stats: StatsSummary;
  revisionDone: number;
  projectsCompleted: number;
  preview: boolean;
}) {
  return (
    <GlassCard
      variant="default"
      className="bento-span-5 flex flex-col justify-between gap-3"
    >
      <div className="panel-head mb-0">
        <div>
          <h2>Learning milestones</h2>
          <p>Quick progress shortcuts.</p>
        </div>
      </div>

      <div className="milestone-links">
        <Link href={pageLink('courses', preview)}>
          <BookOpen size={16} />
          <span>Topics completed</span>
          <strong>{snapshot.topics.length}</strong>
        </Link>
        <Link href={pageLink('revision', preview)}>
          <NotebookPen size={16} />
          <span>Revisions this week</span>
          <strong>{revisionDone}</strong>
        </Link>
        <Link href={pageLink('projects', preview)}>
          <Sprout size={16} />
          <span>Projects completed</span>
          <strong>{projectsCompleted}</strong>
        </Link>
        {stats.upcoming[0] && (
          <Link href={pageLink('courses/' + stats.upcoming[0].course.id, preview)}>
            <Target size={16} />
            <span>Next self-quiz</span>
            <strong>Open</strong>
          </Link>
        )}
      </div>
    </GlassCard>
  );
}
