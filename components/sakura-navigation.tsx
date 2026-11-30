'use client';

import { useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion, type Variants } from 'framer-motion';
import {
  Award,
  BookOpen,
  CalendarDays,
  ChevronUp,
  FolderKanban,
  Home,
  LayoutGrid,
  Map,
  NotebookPen,
  RotateCcw,
  Settings,
  TrendingUp,
  UserRound,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { pageLink } from './navigation';

export type SakuraNavItem = {
  id: string;
  label: string;
  href: string;
  icon: LucideIcon;
  active?: boolean;
};

const PETAL_ANGLES = [0, 72, 144, 216, 288] as const;
const ARC_ANGLES = [-68, -34, 0, 34, 68] as const;
const ARC_RADIUS = 116;

const FLOATING_PETALS = [
  { id: 'p1', x: -124, y: -98, rotate: -38, scale: 0.92, delay: 0.08 },
  { id: 'p2', x: -58, y: -154, rotate: 24, scale: 0.78, delay: 0.14 },
  { id: 'p3', x: 26, y: -164, rotate: -18, scale: 0.85, delay: 0.18 },
  { id: 'p4', x: 108, y: -122, rotate: 46, scale: 0.76, delay: 0.12 },
  { id: 'p5', x: 132, y: -22, rotate: -52, scale: 0.68, delay: 0.2 },
] as const;

const arcContainerVariants: Variants = {
  closed: {
    transition: {
      staggerChildren: 0.045,
      staggerDirection: -1,
    },
  },
  open: {
    transition: {
      staggerChildren: 0.055,
      delayChildren: 0.07,
    },
  },
};

function positionForIndex(index: number) {
  const angle = ARC_ANGLES[index] ?? 0;
  const rad = (angle * Math.PI) / 180;
  return {
    x: Math.round(Math.sin(rad) * ARC_RADIUS * 10) / 10,
    y: Math.round(-Math.cos(rad) * ARC_RADIUS * 10) / 10,
  };
}

export function SakuraNavigation({
  section,
  preview,
  items,
}: {
  section: string;
  preview: boolean;
  items?: SakuraNavItem[];
}) {
  const [open, setOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const reducedMotion = useReducedMotion();
  const pathname = usePathname();
  const menuId = useId();
  const moreMenuId = useId();
  const svgUid = menuId.replace(/[^a-zA-Z0-9_-]/g, '');
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const navItems: SakuraNavItem[] = items ?? [
    {
      id: 'home',
      label: 'Home',
      href: pageLink('dashboard', preview),
      icon: Home,
      active: section === 'dashboard',
    },
    {
      id: 'courses',
      label: 'Courses',
      href: pageLink('courses', preview),
      icon: BookOpen,
      active: section === 'courses',
    },
    {
      id: 'progress',
      label: 'Progress',
      href: pageLink('analytics', preview),
      icon: TrendingUp,
      active: section === 'analytics',
    },
    {
      id: 'friends',
      label: 'Friends',
      href: pageLink('study-together', preview),
      icon: Users,
      active: section === 'study-together',
    },
    {
      id: 'profile',
      label: 'Profile',
      href: pageLink('settings', preview),
      icon: UserRound,
      active: section === 'settings' || section === 'profile',
    },
  ];

  const extraItems: SakuraNavItem[] = [
    {
      id: 'roadmap',
      label: 'Roadmap',
      href: pageLink('roadmap', preview),
      icon: Map,
      active: section === 'roadmap',
    },
    {
      id: 'planner',
      label: 'Planner',
      href: pageLink('planner', preview),
      icon: CalendarDays,
      active: section === 'planner',
    },
    {
      id: 'revision',
      label: 'Revision',
      href: pageLink('revision', preview),
      icon: RotateCcw,
      active: section === 'revision',
    },
    {
      id: 'projects',
      label: 'Projects',
      href: pageLink('projects', preview),
      icon: FolderKanban,
      active: section === 'projects',
    },
    {
      id: 'achievements',
      label: 'Badges',
      href: pageLink('achievements', preview),
      icon: Award,
      active: section === 'achievements',
    },
    {
      id: 'notes',
      label: 'Notes',
      href: pageLink('notes', preview),
      icon: NotebookPen,
      active: section === 'notes',
    },
    {
      id: 'settings',
      label: 'Settings',
      href: pageLink('settings', preview),
      icon: Settings,
      active: section === 'settings',
    },
  ];
  const hasActiveExtra = extraItems.some((item) => item.active && item.id !== 'settings');

  // Close drawer automatically on route transitions
  useEffect(() => {
    setOpen(false);
    setMoreOpen(false);
  }, [pathname]);

  // Reset expandable extra tray whenever the main bloom closes
  useEffect(() => {
    if (!open) setMoreOpen(false);
  }, [open]);

  // Lock background scroll and handle Escape, outside pointer taps, and tablet/desktop resize
  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        if (moreOpen) {
          setMoreOpen(false);
          return;
        }
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    const onPointerDown = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const media = window.matchMedia('(min-width: 769px)');
    const onMediaChange = (event: MediaQueryListEvent) => {
      if (event.matches) setOpen(false);
    };

    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    media.addEventListener('change', onMediaChange);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
      media.removeEventListener('change', onMediaChange);
    };
  }, [open, moreOpen]);

  const bloomSpring = reducedMotion
    ? { duration: 0.14 }
    : { type: 'spring' as const, stiffness: 215, damping: 24, mass: 0.9 };

  return (
    <div className="sakura-mobile-nav">
      <AnimatePresence>
        {open && (
          <motion.div
            key="sakura-backdrop"
            aria-hidden="true"
            className="fixed inset-0 z-[17] bg-[#fbf4f7]/65 backdrop-blur-md"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reducedMotion ? 0.12 : 0.36, ease: 'easeOut' }}
            onClick={() => setOpen(false)}
          />
        )}
      </AnimatePresence>

      <div
        ref={rootRef}
        className="sakura-nav-dock fixed left-1/2 z-[18] -translate-x-1/2 flex flex-col items-center pointer-events-none"
      >
        <AnimatePresence>
          {open && (
            <motion.nav
              key="sakura-arc-menu"
              id={menuId}
              aria-label="Mobile navigation"
              className="relative w-0 h-0 pointer-events-none"
              variants={arcContainerVariants}
              initial="closed"
              animate="open"
              exit="closed"
            >
              {/* Soft curved blossom guide */}
              <motion.svg
                aria-hidden="true"
                viewBox="-145 -145 290 155"
                style={{ originX: '145px', originY: '145px' }}
                className="pointer-events-none absolute -left-[145px] -top-[113px] w-[290px] h-[155px] overflow-visible"
                initial={{ opacity: 0, scale: 0.86 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.88 }}
                transition={{ duration: reducedMotion ? 0.12 : 0.42, ease: [0.22, 1, 0.36, 1] }}
              >
                <defs>
                  <linearGradient id={`${svgUid}-arc`} x1="0%" y1="100%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#f4bfd2" stopOpacity="0.15" />
                    <stop offset="50%" stopColor="#c9a8e0" stopOpacity="0.55" />
                    <stop offset="100%" stopColor="#f4bfd2" stopOpacity="0.15" />
                  </linearGradient>
                </defs>
                <path
                  d="M -108 -44 A 116 116 0 0 1 108 -44"
                  fill="none"
                  stroke={`url(#${svgUid}-arc)`}
                  strokeWidth="1.5"
                  strokeDasharray="4 6"
                  strokeLinecap="round"
                />
              </motion.svg>

              {/* Floating ambient sakura petals */}
              {!reducedMotion &&
                FLOATING_PETALS.map((petal) => (
                  <motion.svg
                    key={petal.id}
                    aria-hidden="true"
                    viewBox="0 0 20 20"
                    className="pointer-events-none absolute left-0 top-[32px] w-4 h-4 -ml-2 -mt-2"
                    initial={{ opacity: 0, x: 0, y: 0, scale: 0.3, rotate: 0 }}
                    animate={{
                      opacity: [0, 0.9, 0.72],
                      x: petal.x,
                      y: [0, petal.y - 4, petal.y],
                      scale: petal.scale,
                      rotate: petal.rotate,
                    }}
                    exit={{
                      opacity: 0,
                      x: petal.x * 0.45,
                      y: petal.y * 0.45,
                      scale: 0.25,
                      transition: { duration: 0.32, ease: 'easeIn' },
                    }}
                    transition={{
                      duration: 0.52,
                      delay: petal.delay,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                  >
                    <path
                      d="M10 18 C5 14 3.5 7.5 6.8 3.6 C8.1 2.2 9.2 3.1 10 4.6 C10.8 3.1 11.9 2.2 13.2 3.6 C16.5 7.5 15 14 10 18 Z"
                      fill="#f8cde0"
                      stroke="#e59fba"
                      strokeWidth="0.7"
                    />
                  </motion.svg>
                ))}

              {/* Five semicircular radial navigation options */}
              {navItems.map((item, index) => {
                const Icon = item.icon;
                const pos = positionForIndex(index);
                const itemVariants: Variants = {
                  closed: {
                    opacity: 0,
                    x: reducedMotion ? pos.x : 0,
                    y: reducedMotion ? pos.y : 10,
                    scale: reducedMotion ? 0.94 : 0.42,
                    transition: reducedMotion
                      ? { duration: 0.12 }
                      : { type: 'spring', stiffness: 300, damping: 27 },
                  },
                  open: {
                    opacity: 1,
                    x: pos.x,
                    y: pos.y,
                    scale: 1,
                    transition: reducedMotion
                      ? { duration: 0.16 }
                      : { type: 'spring', stiffness: 255, damping: 23, mass: 0.86 },
                  },
                };

                return (
                  <motion.div
                    key={item.id}
                    variants={itemVariants}
                    className="pointer-events-auto absolute -left-8 top-0 flex h-16 w-16 items-center justify-center"
                  >
                    <Link
                      href={item.href}
                      onClick={() => setOpen(false)}
                      aria-current={item.active ? 'page' : undefined}
                      className="group flex shrink-0 flex-col items-center gap-1 focus:outline-none"
                    >
                      <span
                        className={
                          'flex h-12 w-12 min-h-[44px] min-w-[44px] items-center justify-center rounded-full border transition-all duration-200 ' +
                          (item.active
                            ? 'border-[#cf7c9e] bg-gradient-to-br from-[#fde5ee] via-[#f9d7e5] to-[#ece0f9] text-[#8b2e52] shadow-[0_8px_22px_rgba(167,71,104,0.26)]'
                            : 'border-[#efd9e3] bg-[#fffafd]/95 text-[#5b445b] shadow-[0_6px_18px_rgba(88,52,74,0.14)] group-hover:border-[#dfb5c8] group-hover:bg-[#fff2f6] group-hover:text-[#913e5c] group-active:scale-95')
                        }
                      >
                        <Icon size={20} strokeWidth={1.85} aria-hidden="true" />
                      </span>
                      <span
                        className={
                          'rounded-full px-2 py-0.5 text-[11px] font-semibold leading-tight tracking-[-0.01em] backdrop-blur-sm transition-colors ' +
                          (item.active
                            ? 'bg-[#fae3ec]/95 text-[#872f50] ring-1 ring-[#e2b4c7]'
                            : 'bg-[#fffafc]/90 text-[#4e394f] ring-1 ring-[#eee0e8] group-hover:text-[#8f3859]')
                        }
                      >
                        {item.label}
                      </span>
                    </Link>
                  </motion.div>
                );
              })}

              {/* Expandable Sakura tray for additional sections */}
              <div className="pointer-events-auto absolute left-0 bottom-[154px] -translate-x-1/2 flex flex-col items-center">
                <AnimatePresence>
                  {moreOpen && (
                    <motion.div
                      id={moreMenuId}
                      initial={{ opacity: 0, y: 10, scale: 0.94 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 8, scale: 0.95 }}
                      transition={{ duration: reducedMotion ? 0.12 : 0.24, ease: [0.22, 1, 0.36, 1] }}
                      className="mb-2.5 max-h-[min(250px,42dvh)] w-[min(326px,calc(100vw-24px))] overflow-y-auto rounded-2xl border border-[#f2d2df] bg-[#fff9fb]/95 p-3 shadow-[0_14px_34px_rgba(110,65,85,0.16)] backdrop-blur-lg"
                    >
                      <p className="mb-2 px-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#7D6874]">
                        More sections
                      </p>
                      <div className="grid grid-cols-2 gap-1.5">
                        {extraItems.map((extra) => {
                          const ExtraIcon = extra.icon;
                          return (
                            <Link
                              key={extra.id}
                              href={extra.href}
                              onClick={() => {
                                setMoreOpen(false);
                                setOpen(false);
                              }}
                              aria-current={extra.active ? 'page' : undefined}
                              className={
                                'flex min-h-[42px] items-center gap-2 rounded-xl border px-2.5 py-2 text-[12px] font-semibold transition-colors ' +
                                (extra.active
                                  ? 'border-[#d894b0] bg-[#fcecf2] text-[#A83D61]'
                                  : 'border-white/90 bg-white/80 text-[#493641] hover:border-[#e9a7be] hover:bg-[#fff3f7] hover:text-[#A83D61]')
                              }
                            >
                              <ExtraIcon size={15} strokeWidth={1.8} aria-hidden="true" />
                              <span className="truncate">{extra.label}</span>
                            </Link>
                          );
                        })}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <button
                  type="button"
                  onClick={() => setMoreOpen((prev) => !prev)}
                  aria-expanded={moreOpen}
                  aria-controls={moreMenuId}
                  className={
                    'inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[11px] font-semibold shadow-[0_6px_18px_rgba(110,65,85,0.14)] backdrop-blur-md transition-colors ' +
                    (moreOpen || hasActiveExtra
                      ? 'border-[#d894b0] bg-[#fcecf2]/95 text-[#A83D61]'
                      : 'border-[#efd9e3] bg-[#fff9fb]/95 text-[#493641] hover:border-[#dfb5c8] hover:text-[#A83D61]')
                  }
                >
                  <LayoutGrid size={13} aria-hidden="true" />
                  <span>{moreOpen ? 'Hide menu' : 'More sections'}</span>
                  <ChevronUp
                    size={13}
                    aria-hidden="true"
                    className={'transition-transform duration-200 ' + (moreOpen ? 'rotate-180' : '')}
                  />
                </button>
              </div>
            </motion.nav>
          )}
        </AnimatePresence>

        {/* Central 64px Sakura Flower Trigger */}
        <motion.div
          className="pointer-events-auto relative"
          animate={
            !open && !reducedMotion
              ? { y: [0, -4, 0] }
              : { y: 0 }
          }
          transition={
            !open && !reducedMotion
              ? { duration: 3.6, repeat: Infinity, ease: 'easeInOut' }
              : { duration: 0.25 }
          }
        >
          {/* Ambient glow ring */}
          <motion.span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-full"
            animate={{
              scale: open ? 1.18 : [1, 1.06, 1],
              opacity: open ? 0.9 : [0.55, 0.8, 0.55],
            }}
            transition={
              open || reducedMotion
                ? { duration: 0.42 }
                : { duration: 3.6, repeat: Infinity, ease: 'easeInOut' }
            }
            style={{
              background:
                'radial-gradient(circle, rgba(244, 184, 208, 0.48) 0%, rgba(215, 193, 240, 0.28) 52%, rgba(255, 255, 255, 0) 76%)',
            }}
          />

          <motion.button
            ref={triggerRef}
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            aria-expanded={open}
            aria-controls={menuId}
            aria-label={open ? 'Close sakura navigation menu' : 'Open sakura navigation menu'}
            whileTap={reducedMotion ? undefined : { scale: 0.94 }}
            animate={{ rotate: open ? 180 : 0 }}
            transition={bloomSpring}
            className="relative flex h-16 w-16 items-center justify-center rounded-full border border-[#f2d2df]/80 bg-[#fff9fb]/80 shadow-[0_10px_28px_rgba(148,70,101,0.24),0_2px_8px_rgba(167,120,185,0.16)] backdrop-blur-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#a74768]"
          >
            <svg
              viewBox="0 0 80 80"
              aria-hidden="true"
              className="h-14 w-14 overflow-visible"
            >
              <defs>
                <linearGradient id={`${svgUid}-petal`} x1="50%" y1="0%" x2="50%" y2="100%">
                  <stop offset="0%" stopColor="#fff4f8" />
                  <stop offset="52%" stopColor="#f9cfe0" />
                  <stop offset="100%" stopColor="#efaec8" />
                </linearGradient>
                <linearGradient id={`${svgUid}-petal-open`} x1="50%" y1="0%" x2="50%" y2="100%">
                  <stop offset="0%" stopColor="#fff7fa" />
                  <stop offset="48%" stopColor="#f7bfd5" />
                  <stop offset="100%" stopColor="#e494b6" />
                </linearGradient>
                <radialGradient id={`${svgUid}-core`} cx="50%" cy="45%" r="55%">
                  <stop offset="0%" stopColor="#fff5fc" />
                  <stop offset="55%" stopColor="#dec4f2" />
                  <stop offset="100%" stopColor="#c49be0" />
                </radialGradient>
              </defs>

              {PETAL_ANGLES.map((angle, i) => (
                <g key={angle} transform={`translate(40 40) rotate(${angle})`}>
                  <motion.g
                    style={{ originX: 0, originY: 0 }}
                    animate={
                      reducedMotion
                        ? undefined
                        : {
                            y: open ? -3.4 : 0,
                            scale: open ? 1.1 : 0.98,
                          }
                    }
                    transition={{
                      ...bloomSpring,
                      delay: reducedMotion ? 0 : i * 0.018,
                    }}
                  >
                    <path
                      d="M0 -1.5 C-8.8 -7.2 -15.6 -19 -9.8 -28.8 C-6.8 -32.8 -2.4 -31.2 0 -27.4 C2.4 -31.2 6.8 -32.8 9.8 -28.8 C15.6 -19 8.8 -7.2 0 -1.5 Z"
                      fill={open ? `url(#${svgUid}-petal-open)` : `url(#${svgUid}-petal)`}
                      stroke="#df98b5"
                      strokeWidth="1.05"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M0 -5.5 Q0 -15.5 0 -21.5"
                      fill="none"
                      stroke="#fff8fb"
                      strokeOpacity="0.72"
                      strokeWidth="1"
                      strokeLinecap="round"
                    />
                  </motion.g>
                </g>
              ))}

              {/* Lavender-pink flower heart */}
              <g transform="translate(40 40)">
                <motion.g
                  style={{ originX: 0, originY: 0 }}
                  animate={{ scale: open ? 1.12 : 1 }}
                  transition={bloomSpring}
                >
                  <circle
                    cx="0"
                    cy="0"
                    r="8.4"
                    fill={`url(#${svgUid}-core)`}
                    stroke="#fff5fa"
                    strokeWidth="1.2"
                  />
                  {PETAL_ANGLES.map((angle) => {
                    const rad = ((angle - 90) * Math.PI) / 180;
                    const sx = Math.cos(rad) * 5.2;
                    const sy = Math.sin(rad) * 5.2;
                    return (
                      <circle
                        key={`stamen-${angle}`}
                        cx={sx}
                        cy={sy}
                        r="1.1"
                        fill="#9b5478"
                        fillOpacity="0.82"
                      />
                    );
                  })}
                  <circle cx="0" cy="0" r="2.2" fill="#fff7fb" />
                </motion.g>
              </g>
            </svg>
          </motion.button>
        </motion.div>
      </div>
    </div>
  );
}
