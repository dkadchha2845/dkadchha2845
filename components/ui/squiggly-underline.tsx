"use client";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";

/**
 * Links with a hand-drawn squiggle under the current one. The squiggle glides
 * from link to link and redraws itself as it lands.
 *
 * Adapted for this site: the colour is `currentColor` of the squiggle (red,
 * from CSS), the stroke is drawn to the width of each label instead of a fixed
 * 37px, links really navigate, and the page can say which one is current
 * (`selected`, null for none). It also follows the pointer and the keyboard
 * focus, and returns to the current link when they leave.
 */
export interface NavItem {
  name: string;
  href?: string;
  /** What to show instead of the plain name. */
  label?: ReactNode;
}

const PATH = "M1 5.39971C7.48565 -1.08593 6.44837 -0.12827 8.33643 6.47992C8.34809 6.52075 11.6019 2.72875 12.3422 2.33912C13.8991 1.5197 16.6594 2.96924 18.3734 2.96924C21.665 2.96924 23.1972 1.69759 26.745 2.78921C29.7551 3.71539 32.6954 3.7794 35.8368 3.7794";
const WIDTH = 37;

/** The same line for any width: every x is stretched, the pen stays 2px. */
function squiggle(width: number) {
  let i = 0;
  return PATH.replace(/-?\d+(\.\d+)?/g, (n) => (i++ % 2 ? n : ((parseFloat(n) * width) / WIDTH).toFixed(2)));
}

function Line() {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => setWidth(box.current?.offsetWidth ?? 0), []);
  return (
    <motion.div
      ref={box}
      layoutId="squiggly"
      className="squiggly__line"
      aria-hidden="true"
      exit={{ opacity: 0, transition: { duration: 0.2 } }}
      transition={{ type: "spring", stiffness: 420, damping: 34 }}
    >
      {width > 0 && (
        <svg width={width} height="8" viewBox={`0 0 ${width} 8`} fill="none">
          <motion.path
            d={squiggle(width)}
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.6 }}
          />
        </svg>
      )}
    </motion.div>
  );
}

export const SquigglyUnderline = ({
  items,
  selected,
  linkClassName = "",
  linkProps,
}: {
  items?: NavItem[];
  /** href of the current link, null for none. Leave out and the last click decides. */
  selected?: string | null;
  linkClassName?: string;
  linkProps?: Record<string, string>;
}) => {
  const navigation: NavItem[] = items || [
    { name: "Home", href: "#" },
    { name: "About", href: "#" },
    { name: "Services", href: "#" },
  ];
  const key = (item: NavItem) => item.href || item.name;
  const [clicked, setClicked] = useState<string | null>(key(navigation[0]));
  const [pointed, setPointed] = useState<string | null>(null);
  const current = selected === undefined ? clicked : selected;
  const underlined = pointed ?? current;

  return (
    <>
      {navigation.map((item) => {
        const id = key(item);
        return (
          <a
            key={id}
            href={item.href || "#"}
            {...linkProps}
            className={`${linkClassName}${id === current ? " is-active" : ""}`}
            aria-current={id === current ? "true" : undefined}
            onClick={() => setClicked(id)}
            onPointerEnter={(e) => e.pointerType === "mouse" && setPointed(id)}
            onPointerLeave={() => setPointed(null)}
            onFocus={(e) => e.currentTarget.matches(":focus-visible") && setPointed(id)}
            onBlur={() => setPointed(null)}
          >
            {item.label ?? item.name}
            <AnimatePresence>{id === underlined && <Line key="line" />}</AnimatePresence>
          </a>
        );
      })}
    </>
  );
};
