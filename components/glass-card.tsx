'use client';

import { useRef, type ComponentPropsWithoutRef, type PointerEvent } from 'react';
import { cn } from './ui/primitives';

export type GlassVariant = 'default' | 'sakura' | 'lavender' | 'highlight';

const VARIANT_CLASSES: Record<GlassVariant, string> = {
  default: 'glass-card',
  sakura: 'glass-sakura',
  lavender: 'glass-lavender',
  highlight: 'glass-highlight',
};

type GlassCardProps = ComponentPropsWithoutRef<'section'> & {
  variant?: GlassVariant;
  interactive?: boolean;
  spotlight?: boolean;
};

/**
 * Translucent frosted-glass surface with optional subtle pointer specular sheen on desktop.
 */
export function GlassCard({
  variant = 'default',
  interactive = true,
  spotlight = true,
  className,
  onPointerMove,
  children,
  ...props
}: GlassCardProps) {
  const cardRef = useRef<HTMLElement>(null);

  function handlePointerMove(event: PointerEvent<HTMLElement>) {
    onPointerMove?.(event);
    if (!spotlight || !interactive || event.pointerType !== 'mouse') return;
    const node = cardRef.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    const x = Math.round(((event.clientX - rect.left) / Math.max(1, rect.width)) * 100);
    const y = Math.round(((event.clientY - rect.top) / Math.max(1, rect.height)) * 100);
    node.style.setProperty('--mx', `${x}%`);
    node.style.setProperty('--my', `${y}%`);
  }

  return (
    <section
      ref={cardRef}
      onPointerMove={handlePointerMove}
      className={cn(
        'panel',
        VARIANT_CLASSES[variant],
        interactive && 'glass-interactive',
        className
      )}
      {...props}
    >
      {children}
    </section>
  );
}
