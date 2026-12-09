type IconName = "whatsapp" | "phone" | "pin" | "clock" | "arrow-up-right" | "arrow-left" | "arrow-right" | "star";

export default function UiIcon({ name, className, filled = false }: { name: IconName; className?: string; filled?: boolean }) {
  const common = { fill: name === "star" && filled ? "currentColor" : "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return <svg className={`ui-icon ${className ?? ""}`} viewBox="0 0 24 24" aria-hidden="true" focusable="false" {...common}>
    {name === "whatsapp" && <><path d="M20.2 11.6a8.1 8.1 0 0 1-11.9 7.1L4 20l1.3-4.1a8.1 8.1 0 1 1 14.9-4.3Z"/><path d="M9 8.2c.2-.5.4-.5.7-.5h.5c.2 0 .4.1.5.4l.8 1.8c.1.2.1.4-.1.6l-.6.7c-.2.2-.2.4 0 .6.5.9 1.3 1.6 2.2 2.1.2.1.4.1.6-.1l.7-.8c.2-.2.4-.3.7-.2l1.6.8c.3.1.4.3.4.5 0 .4-.2 1.1-.7 1.5-.5.5-1.2.7-1.8.7-.6 0-1.4-.2-2.2-.6-1.1-.5-2.3-1.5-3.2-2.6-.8-.9-1.3-2-1.4-2.8-.1-.8.2-1.5.5-2.1Z"/></>}
    {name === "phone" && <path d="M7.2 3.5h2.4l1.2 4-1.6 1.7a14 14 0 0 0 5.6 5.6l1.7-1.6 4 1.2v2.4a2 2 0 0 1-2.2 2A16 16 0 0 1 5.2 5.7a2 2 0 0 1 2-2.2Z"/>}
    {name === "pin" && <><path d="M19 10.2c0 5-7 11-7 11s-7-6-7-11a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2.2"/></>}
    {name === "clock" && <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>}
    {name === "arrow-up-right" && <><path d="M7 17 17 7"/><path d="M8 7h9v9"/></>}
    {name === "arrow-left" && <><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></>}
    {name === "arrow-right" && <><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></>}
    {name === "star" && <path d="m12 2.8 2.8 5.8 6.4.9-4.6 4.5 1.1 6.3-5.7-3-5.7 3 1.1-6.3-4.6-4.5 6.4-.9L12 2.8Z"/>}
  </svg>;
}
