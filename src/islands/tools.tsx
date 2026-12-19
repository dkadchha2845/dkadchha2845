/* ============================================================
   Tools island: the folders of app icons in About, drawn by
   components/ui/icon-folder.tsx. The list in index.html (#toolFolders)
   is the content: one <li data-folder="Title"> with the tool names,
   separated by commas. It stays a plain list without this file. A new
   tool needs an icon in src/islands/tool-icons.tsx.
   Build: npm run islands
   ============================================================ */
import { useEffect, useRef, useState, useSyncExternalStore } from "react"
import { createRoot } from "react-dom/client"
import { IconFolder } from "@/components/ui/icon-folder"
import { TOOL_ICONS } from "./tool-icons"

type Folder = { title: string; tools: string[] }

const root = document.documentElement
const theme = () => (root.dataset.theme === "light" ? "light" : "dark")
const watch = (fn: () => void) => {
  window.addEventListener("dk:theme", fn)
  return () => window.removeEventListener("dk:theme", fn)
}

function ToolFolder({ title, tools }: Folder) {
  const ref = useRef<HTMLDivElement>(null)
  const [spread, setSpread] = useState(70)
  // the fan, also when it opens wider, stays inside a narrow folder
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setSpread(Math.min(70, Math.floor((e.contentRect.width - 125) / (Math.max(1, tools.length - 1) * 1.15)))))
    if (ref.current) ro.observe(ref.current)
    return () => ro.disconnect()
  }, [tools.length])
  return (
    <div ref={ref} className="folders__one">
      <IconFolder title={title} tags={tools} icons={tools.map((label) => ({ ...TOOL_ICONS[label], label }))} theme={useSyncExternalStore(watch, theme)} spread={spread} />
    </div>
  )
}

const home = document.getElementById("toolFolders")
if (home) {
  const folders: Folder[] = [...home.querySelectorAll<HTMLElement>("[data-folder]")].map((li) => ({
    title: li.dataset.folder || "",
    tools: (li.querySelector("[data-tools]")?.textContent || "").split(",").map((t) => t.trim()).filter((t) => TOOL_ICONS[t]),
  }))
  home.classList.add("is-on")
  createRoot(home).render(folders.map((f) => <ToolFolder key={f.title} {...f} />))
}
