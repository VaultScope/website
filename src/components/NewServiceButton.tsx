import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown, Cpu, FolderLock, Gamepad2, HardDrive, Plus, Server, type LucideIcon } from 'lucide-react';

interface ServiceType {
  label: string;
  hint: string;
  to: string;
  icon: LucideIcon;
}

const NEW_SERVICE_TYPES: ServiceType[] = [
  { label: 'Cloud VPS', hint: 'KVM server with full root access', to: '/dashboard/new?category=vps', icon: Server },
  { label: 'Dedicated server', hint: 'Bare metal, ready within 7 business days', to: '/dashboard/new?category=ds', icon: HardDrive },
  { label: 'OCD app', hint: 'Open source apps in one click', to: '/dashboard/new?category=odp', icon: Cpu },
  { label: 'Game server', hint: 'Minecraft, Rust, Palworld and more', to: '/dashboard/new?category=game', icon: Gamepad2 },
  { label: 'SFTP storage', hint: 'Encrypted storage you reach over SFTP', to: '/dashboard/new?category=storage', icon: FolderLock },
];

/**
 * The dashboard's one button for ordering something. The main part opens the order page; the
 * arrow opens a menu that goes straight to one kind of service.
 */
export function NewServiceButton() {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const location = useLocation();

  // Close when the page changes (a menu item was followed).
  useEffect(() => setOpen(false), [location.pathname, location.search]);

  useEffect(() => {
    if (!open) return;
    itemRefs.current[0]?.focus();
    const onPointer = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onPointer);
    return () => document.removeEventListener('mousedown', onPointer);
  }, [open]);

  const onMenuKey = (e: ReactKeyboardEvent) => {
    const items = itemRefs.current.filter(Boolean) as HTMLAnchorElement[];
    const at = items.indexOf(document.activeElement as HTMLAnchorElement);
    if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
      toggleRef.current?.focus();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      items[(at + 1) % items.length]?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      items[(at - 1 + items.length) % items.length]?.focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      items[0]?.focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      items[items.length - 1]?.focus();
    } else if (e.key === 'Tab') {
      setOpen(false);
    }
  };

  return (
    <div ref={rootRef} className="relative">
      <div className="inline-flex h-8 items-stretch rounded-md bg-[var(--cta-bg)] text-[var(--cta-fg)] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]">
        <Link
          to="/dashboard/new"
          aria-label="New service"
          className="inline-flex items-center gap-1.5 rounded-l-md pl-2.5 pr-2.5 sm:pr-3 text-xs font-medium hover:bg-[var(--cta-hover)] transition-colors max-sm:rounded-r-md"
        >
          <Plus className="w-3.5 h-3.5" strokeWidth={2.25} aria-hidden="true" />
          <span className="hidden sm:inline">New service</span>
        </Link>
        <span aria-hidden="true" className="hidden sm:block w-px my-1.5 bg-current opacity-25" />
        <button
          ref={toggleRef}
          type="button"
          onClick={() => setOpen((v) => !v)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setOpen(true);
            }
          }}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-label="Choose what to order"
          className="hidden sm:inline-flex items-center justify-center w-7 rounded-r-md hover:bg-[var(--cta-hover)] transition-colors cursor-pointer"
        >
          <ChevronDown
            className={`w-3.5 h-3.5 transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
            aria-hidden="true"
          />
        </button>
      </div>

      {open && (
        <div
          role="menu"
          aria-label="Order a new service"
          onKeyDown={onMenuKey}
          className="absolute right-0 top-full mt-2 w-72 vs-dropdown-panel p-1.5 z-50"
        >
          {NEW_SERVICE_TYPES.map((t, i) => (
            <Link
              key={t.to}
              ref={(el) => {
                itemRefs.current[i] = el;
              }}
              to={t.to}
              role="menuitem"
              tabIndex={-1}
              className="flex items-center gap-3 rounded-md px-2.5 py-2 hover:bg-[var(--bg-hover)] focus:bg-[var(--bg-hover)] focus:outline-none transition-colors"
            >
              <span className="w-8 h-8 rounded-md bg-[var(--accent-subtle)] flex items-center justify-center shrink-0">
                <t.icon className="w-4 h-4 text-[var(--accent-bright)]" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block text-xs font-medium text-[var(--fg)]">{t.label}</span>
                <span className="block text-[11px] text-[var(--fg-muted)] truncate">{t.hint}</span>
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
