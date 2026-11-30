'use client';

import type { CSSProperties } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  CalendarDays,
  Check,
  ChevronRight,
  CircleDashed,
  Clock,
  Code,
  Flame,
  Flower,
  GraduationCap,
  Plus,
  Sprout,
  Target,
  Timer,
  UsersRound,
  X,
} from 'kubai-icons-react/line';
import type { Catalog } from '@/lib/catalog';
import {
  addDays,
  dateLabel,
  hours,
  learningStats,
  percent,
  weekPlan,
  weeklyTarget,
  type Snapshot,
} from '@/lib/learning';
import { Avatar, Blossom } from './brand';
import { useBrowserState } from './browser-state';
import {
  AchievementsCard,
  AiStudyCoachCard,
  DailyMissionsCard,
  MilestonesCard,
  ProgressRing,
  WeeklyActivityCard,
} from './dashboard-bento';
import { CountUp } from './garden-motion';
import { GlassCard } from './glass-card';
import { pageLink } from './navigation';
import { usePartner } from './partner';
import { Kudos, PartnerInvite } from './partner-invite';
import SakuraGarden from './sakura/SakuraGarden';
import { LogStudy, useStudy } from './study-workspace';
import { Button, Progress } from './ui/primitives';

export function MonthTimeline({
  catalog,
  snapshot,
  preview,
}: {
  catalog: Catalog;
  snapshot: Snapshot;
  preview: boolean;
}) {
  const stats = learningStats(catalog, snapshot);
  return (
    <div className="timeline">
      {catalog.months.map(({ month, title }) => {
        const courses = stats.courses.filter((course) => course.month === month);
        const complete =
          courses.length > 0 && courses.every((c) => c.done === c.total && c.total > 0);
        const active = stats.current?.month === month;
        return (
          <Link
            key={month}
            href={pageLink('roadmap', preview) + '#month-' + month}
            className={'timeline-month ' + (active ? 'active ' : '') + (complete ? 'complete' : '')}
            title={title}
            aria-current={active ? 'step' : undefined}
          >
            <span className="timeline-node">
              {complete ? <Check size={17} /> : active ? <Blossom size={18} /> : month}
            </span>
            <span>Month {month}</span>
            <small>{title}</small>
          </Link>
        );
      })}
    </div>
  );
}

export function Dashboard({
  catalog,
  snapshot,
  preview,
}: {
  catalog: Catalog;
  snapshot: Snapshot;
  preview: boolean;
}) {
  const stats = learningStats(catalog, snapshot);
  const { current, module, next } = stats;
  const phase = catalog.phases.find((p) => p.id === current?.phase_id);
  const { openStudy, celebration, studyOpenedAt } = useStudy();
  const [dismissed, setDismissed] = useBrowserState('guide:' + snapshot.profile.id, false);
  const progress = current ? percent(current.done, current.total) : 100;
  const partnerState = usePartner(snapshot, preview);
  const partner = partnerState.partners.find((p) => p.id !== snapshot.profile.id);
  const revisionDone = snapshot.revisions.filter(
    (r) =>
      r.completed_at &&
      r.completed_at.slice(0, 10) >= stats.week &&
      r.completed_at.slice(0, 10) <= stats.today
  ).length;
  const projectsCompleted = snapshot.projects.filter((p) => p.status === 'Completed').length;
  const todayMinutes = snapshot.sessions
    .filter((s) => s.study_date === stats.today)
    .reduce((sum, s) => sum + s.minutes, 0);

  const cards = [
    {
      label: 'Overall progress',
      format: 'growth' as const,
      value: stats.growth,
      meta: stats.done.size + ' of ' + stats.all + ' items',
      icon: Target,
      tone: 'rose',
      glass: 'glass-card',
      to: 'roadmap',
      ringValue: stats.growth,
      barValue: stats.growth,
      barTone: 'rose',
    },
    {
      label: 'Weekly study',
      format: 'hours' as const,
      value: stats.weekMinutes,
      meta: weeklyTarget(snapshot.profile) + ' target',
      icon: Clock,
      tone: 'lavender',
      glass: 'glass-lavender',
      to: 'analytics',
      ringValue: null as number | null,
      barValue: null as number | null,
      barTone: 'lavender',
    },
    {
      label: 'Courses done',
      format: 'integer' as const,
      value: stats.completed,
      meta: 'of ' + catalog.courses.length + ' on roadmap',
      icon: GraduationCap,
      tone: 'sage',
      glass: 'glass-highlight',
      to: 'courses',
      ringValue: null as number | null,
      barValue: percent(stats.completed, catalog.courses.length),
      barTone: 'sage',
    },
    {
      label: 'Study streak',
      format: 'integer' as const,
      value: stats.dayStreak,
      meta: stats.dayStreak === 1 ? 'day active' : 'days active',
      icon: Flame,
      tone: 'peach',
      glass: 'glass-sakura',
      to: 'planner',
      ringValue: null as number | null,
      barValue: percent(todayMinutes, snapshot.profile.daily_minutes),
      barTone: 'peach',
    },
  ];

  const phaseSkills = catalog.phases.map((p) => {
    const phaseCourses = stats.courses.filter((c) => c.phase_id === p.id);
    const total = phaseCourses.reduce((sum, c) => sum + c.total, 0);
    const done = phaseCourses.reduce((sum, c) => sum + c.done, 0);
    return { id: p.id, short: p.short, pct: percent(done, total) };
  });

  const partnerWeekMinutes = partner
    ? partner.study_days
        .filter((d) => d.study_date >= stats.week && d.study_date <= stats.today)
        .reduce((sum, d) => sum + d.minutes, 0)
    : 0;
  const sharedWeekDays = partner
    ? new Set([
        ...snapshot.sessions
          .filter((s) => s.study_date >= stats.week && s.study_date <= stats.today)
          .map((s) => s.study_date),
        ...partner.study_days
          .filter((d) => d.study_date >= stats.week && d.study_date <= stats.today && d.minutes > 0)
          .map((d) => d.study_date),
      ]).size
    : 0;

  const moduleTopics = module ? module.topics.slice(0, 3) : [];

  return (
    <div className="dashboard">
      <div className="bento-grid">
        {/* Top Row (Asymmetric 7x2 + 2x2 Compact Cluster) */}
        <section className="welcome-hero glass-sakura glass-aura-sakura bento-span-7 bento-row-2">
          <SakuraGarden
            learnerId={snapshot.profile.id}
            overallProgress={stats.growth}
            learningStreak={stats.dayStreak}
            burstAt={studyOpenedAt}
            courses={stats.courses.map((c) => ({
              id: c.id,
              title: c.title,
              phase: catalog.phases.find((p) => p.id === c.phase_id)?.position ?? 1,
              progress: percent(c.done, c.total),
              href: pageLink('courses/' + c.id, preview),
            }))}
          />
          <div className="hero-content">
            <p className="hero-date">
              <CalendarDays size={15} />
              {dateLabel(stats.today, { weekday: 'long', month: 'long', day: 'numeric' })}
            </p>
            <h1 className="hero-greeting">
              <span>Hello, {snapshot.profile.display_name.split(' ')[0]}</span>
              <span className="hero-flower" aria-label="cherry blossom">
                🌸
              </span>
            </h1>
            <p className="hero-subtitle">Every small step helps your knowledge blossom.</p>
            <div className="hero-goal-pill">
              <Target size={14} className="text-[#A83D61]" aria-hidden="true" />
              <span>
                Today’s goal: <strong>{todayMinutes}</strong> / {snapshot.profile.daily_minutes} min
                {todayMinutes >= snapshot.profile.daily_minutes ? ' · Complete' : ''}
              </span>
            </div>
            <div className="hero-actions">
              {current ? (
                <Button onClick={() => openStudy({ tab: 'focus', courseId: current.id })}>
                  <BookOpen size={17} /> Continue learning
                </Button>
              ) : (
                <Button asChild>
                  <Link href={pageLink('roadmap', preview)}>View roadmap</Link>
                </Button>
              )}
              <LogStudy />
            </div>
          </div>
        </section>

        <div className="bento-stats-cluster">
          {cards.map(
            (
              { label, value, meta, format, icon: Icon, tone, glass, to, ringValue, barValue, barTone },
              index
            ) => (
              <Link
                href={pageLink(to, preview)}
                className={`stat-card ${glass} glass-interactive`}
                key={label}
                title={
                  to === 'roadmap'
                    ? 'Completed learning items plus practice credit for up to 336 study hours. Finish all items to reach 100%.'
                    : undefined
                }
                style={{ '--enter-delay': index * 50 + 'ms' } as CSSProperties}
              >
                <div className="stat-top">
                  <span
                    className={
                      'tile-icon tone-' +
                      tone +
                      (to === 'planner' && stats.dayStreak ? ' active-flame' : '')
                    }
                  >
                    <Icon size={18} />
                    {to === 'planner' && celebration > 0 && (
                      <span key={celebration} aria-hidden className="kudos-burst">
                        {[0, 1, 2, 3, 4, 5].map((n) => (
                          <i key={n} style={{ '--angle': n * 60 + 'deg' } as CSSProperties} />
                        ))}
                      </span>
                    )}
                  </span>
                  <span className="stat-label">{label}</span>
                  {ringValue !== null && (
                    <span className="stat-top-ring">
                      <ProgressRing value={ringValue} size={30} strokeWidth={3.6} />
                    </span>
                  )}
                </div>

                <div className="stat-metric-block">
                  <strong>
                    <CountUp value={value} format={format} />
                  </strong>
                  <small>{meta}</small>
                </div>

                <div className="stat-footer-viz">
                  {to === 'analytics' ? (
                    <div className="mini-week" aria-label="Days studied this week">
                      {weekPlan.map((day, i) => {
                        const date = addDays(stats.week, i);
                        const logged = snapshot.sessions.some((s) => s.study_date === date);
                        return (
                          <span
                            key={day.day}
                            className={(logged ? 'studied ' : '') + (date === stats.today ? 'today' : '')}
                            aria-label={day.day + (logged ? ', studied' : ', no session')}
                            title={day.day + (logged ? ' · studied' : '')}
                          >
                            {day.day[0]}
                          </span>
                        );
                      })}
                    </div>
                  ) : (
                    barValue !== null && (
                      <Progress
                        className={`stat-bar stat-bar-${barTone}`}
                        value={barValue}
                        label={to === 'planner' ? "Today's study goal progress" : label}
                      />
                    )
                  )}
                </div>
              </Link>
            )
          )}
        </div>

        {!dismissed && stats.growth === 0 && (
          <section className="quick-start glass-highlight bento-span-12" aria-label="Get started">
            <span className="guide-title">
              <Sprout size={18} />
              Get started
            </span>
            <div className="guide-actions">
              {current && next && (
                <Link href={pageLink('courses/' + current.id, preview) + '#' + module?.id}>
                  <BookOpen size={15} />
                  Open {next.title}
                </Link>
              )}
              <button onClick={() => openStudy({ tab: 'focus', courseId: current?.id })}>
                <Timer size={15} />
                25 min focus session
              </button>
              {!partner && (
                <PartnerInvite
                  preview={preview}
                  trigger={
                    <button>
                      <UsersRound size={15} />
                      Invite a partner
                    </button>
                  }
                />
              )}
            </div>
            <button
              aria-label="Dismiss getting started guide"
              className="icon-button guide-close"
              onClick={() => setDismissed(true)}
            >
              <X size={16} />
            </button>
          </section>
        )}

        {/* Dominant Continue Learning (7x2) + Stacked AI Study Coach & Daily Missions (5+5) */}
        <GlassCard
          variant="sakura"
          className="bento-span-7 bento-row-2 bento-dominant glass-aura-sakura current-panel flex flex-col justify-between gap-4"
        >
          <div>
            <div className="panel-head">
              <div>
                <span className="bento-pill bento-pill-rose mb-1.5">Active focus</span>
                <h2>Continue learning</h2>
                <p>Pick up right where you left off in your curriculum.</p>
              </div>
              <Link className="text-link" href={pageLink('courses', preview)}>
                All courses <ChevronRight size={15} />
              </Link>
            </div>

            {current ? (
              <div className="dominant-course-shell">
                <div className="flex items-start justify-between gap-4">
                  <div className="course-overview min-w-0">
                    <span className="course-emblem">
                      <Code size={26} />
                    </span>
                    <div className="course-overview-info">
                      <span className="phase-pill">
                        Phase {phase?.position} · {phase?.short}
                      </span>
                      <h3>
                        <Link href={pageLink('courses/' + current.id, preview)}>
                          {current.title}
                        </Link>
                      </h3>
                      <p>
                        {current.provider} <span>·</span> Coursera
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col items-center gap-1">
                    <ProgressRing value={progress} size={56} strokeWidth={5} />
                    <span className="text-[11px] font-bold text-[#A83D61]">{progress}%</span>
                  </div>
                </div>

                <div>
                  <div className="course-progress-line mt-0">
                    <span>
                      {current.done} of {current.total} items completed
                    </span>
                    <strong>{progress}% complete</strong>
                  </div>
                  <Progress value={progress} label="Course progress" />
                </div>

                {module && (
                  <div className="dominant-module-steps">
                    <div className="flex items-center justify-between text-xs font-semibold text-[#6D5E69]">
                      <span>Current module · {module.title}</span>
                      <span>{module.topics.length} topics</span>
                    </div>
                    {moduleTopics.map((topic) => {
                      const isDone = stats.done.has(topic.id);
                      const isNext = next?.id === topic.id;
                      return (
                        <Link
                          key={topic.id}
                          href={pageLink('courses/' + current.id, preview) + '#' + module.id}
                          className={`dominant-step-row ${isDone ? 'done' : ''}`}
                        >
                          <span className="dominant-step-dot" aria-hidden="true">
                            {isDone ? <Check size={13} /> : <CircleDashed size={14} />}
                          </span>
                          <strong className="flex-1 truncate font-semibold">{topic.title}</strong>
                          <span className="text-[11px] font-semibold text-[#A83D61]">
                            {isDone ? 'Done' : isNext ? 'Next up' : 'Open'}
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              <div className="empty-state">
                <Blossom /> You’ve completed the roadmap.
              </div>
            )}
          </div>

          {current && (
            <div className="inline-actions">
              <Button onClick={() => openStudy({ tab: 'focus', courseId: current.id })}>
                <BookOpen size={16} /> Resume learning
              </Button>
              <Button asChild variant="outline">
                <Link href={pageLink('courses/' + current.id, preview)}>Open course checklist</Link>
              </Button>
            </div>
          )}
        </GlassCard>

        <AiStudyCoachCard
          snapshot={snapshot}
          stats={stats}
          todayMinutes={todayMinutes}
          preview={preview}
          onStartFocus={() => openStudy({ tab: 'focus', courseId: current?.id })}
        />

        <DailyMissionsCard
          snapshot={snapshot}
          stats={stats}
          todayMinutes={todayMinutes}
          onStartFocus={() => openStudy({ tab: 'focus', courseId: current?.id })}
        />

        {/* Flipped Asymmetric Row (4 + 8): Study Together + Wide Flower Heatmap */}
        <GlassCard
          variant="lavender"
          className="bento-span-4 glass-aura-lavender together-panel"
        >
          <div className="panel-head">
            <div>
              <h2>Study together</h2>
              <p>Share the journey with a friend.</p>
            </div>
            <span className="tile-icon tone-lavender">
              <UsersRound size={19} />
            </span>
          </div>
          <div className="together-body">
            <div className="duo-avatar">
              <Avatar
                name={snapshot.profile.display_name}
                url={snapshot.profile.avatar_url}
                size="large"
              />
              {partner ? (
                <Avatar name={partner.name} url={partner.avatar} size="large" />
              ) : (
                <span className="avatar avatar-large avatar-empty">
                  <Plus size={20} />
                </span>
              )}
              <span className="duo-blossom">
                <Flower size={16} />
              </span>
            </div>
            <h3>{partner ? 'Growing Together 🌸' : 'Room for one more'}</h3>
            <p>
              {partner
                ? partner.name + ' · ' + hours(partnerWeekMinutes) + ' this week'
                : 'Invite a study partner to share milestones, challenges, and stay in sync.'}
            </p>
            {partner && (
              <div className="w-full max-w-[260px] pt-1 text-left">
                <div className="mb-1 flex justify-between text-[11px] font-semibold text-[#6D5E69]">
                  <span>Weekly duo challenge</span>
                  <span className="text-[#A83D61]">{sharedWeekDays}/7 active days</span>
                </div>
                <Progress
                  value={percent(sharedWeekDays, 7)}
                  label="Weekly duo challenge consistency"
                />
              </div>
            )}
            <div className="partner-actions">
              {partner ? (
                <>
                  <Button asChild variant="soft">
                    <Link href={pageLink('study-together', preview)}>
                      <UsersRound size={16} />
                      View shared progress
                    </Link>
                  </Button>
                  <Kudos recipient={partner.id} viewer={snapshot.profile.id} />
                </>
              ) : (
                <PartnerInvite preview={preview} />
              )}
            </div>
          </div>
        </GlassCard>

        <WeeklyActivityCard snapshot={snapshot} stats={stats} preview={preview} />

        {/* Panoramic 12-Col Learning Roadmap */}
        <GlassCard variant="default" className="bento-span-12 roadmap-panel">
          <div className="panel-head">
            <div>
              <h2>Your learning roadmap</h2>
              <p>Eight flexible months, from Python libraries to NLP engineering.</p>
            </div>
            <Link className="text-link" href={pageLink('roadmap', preview)}>
              View roadmap <ChevronRight size={15} />
            </Link>
          </div>
          <MonthTimeline catalog={catalog} snapshot={snapshot} preview={preview} />
          <div className="phase-skill-strip" aria-label="Skill phase progress">
            {phaseSkills.map((skill) => (
              <Link
                key={skill.id}
                href={pageLink('courses', preview) + '?phase=' + skill.id}
                className="phase-skill-chip transition-colors hover:bg-white"
              >
                <span>{skill.short}</span>
                <strong>{skill.pct}%</strong>
              </Link>
            ))}
          </div>
        </GlassCard>

        {/* Bottom Asymmetric Split (7 + 5): Achievements + Learning Milestones */}
        <AchievementsCard snapshot={snapshot} preview={preview} />

        <MilestonesCard
          snapshot={snapshot}
          stats={stats}
          revisionDone={revisionDone}
          projectsCompleted={projectsCompleted}
          preview={preview}
        />
      </div>
    </div>
  );
}
