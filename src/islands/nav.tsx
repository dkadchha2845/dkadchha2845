/* ============================================================
   Nav island: the header links get the squiggly underline from
   components/ui/squiggly-underline.tsx. The plain links already in
   index.html are the list, so the nav works (and can be edited)
   without this file. main.js says which section is on screen:
   <html data-section="#work"> plus a "dk:section" event.
   Build: npm run islands
   ============================================================ */
import { useSyncExternalStore } from "react"
import { createRoot } from "react-dom/client"
import { MotionConfig } from "framer-motion"
import { SquigglyUnderline, type NavItem } from "@/components/ui/squiggly-underline"

const root = document.documentElement
const section = () => root.dataset.section || null
const watch = (fn: () => void) => {
  window.addEventListener("dk:section", fn)
  return () => window.removeEventListener("dk:section", fn)
}

function Nav({ items }: { items: NavItem[] }) {
  return (
    <MotionConfig reducedMotion="user">
      <SquigglyUnderline items={items} selected={useSyncExternalStore(watch, section)} linkClassName="nav-link" linkProps={{ "data-nav": "" }} />
    </MotionConfig>
  )
}

const nav = document.querySelector<HTMLElement>(".header__nav")
if (nav) {
  const items = [...nav.querySelectorAll<HTMLAnchorElement>("a")].map((a, i) => {
    const name = a.querySelector(".nav-link__label span")?.textContent || a.textContent || ""
    return {
      name,
      href: a.getAttribute("href") || "#",
      label: (
        <>
          <span className="nav-link__num">{String(i + 1).padStart(2, "0")}</span>
          <span className="nav-link__label"><span>{name}</span><span aria-hidden="true">{name}</span></span>
        </>
      ),
    }
  })
  nav.classList.add("is-squiggly")
  createRoot(nav).render(<Nav items={items} />)
}
