import Link from "next/link";
import { LuChevronLeft } from "react-icons/lu";

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  backHref?: string;
  children?: React.ReactNode;
}

export default function PageHeader({
  title,
  subtitle,
  backHref,
  children,
}: PageHeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-gray-100 bg-white px-4 py-3">
      <div className="flex items-center gap-2">
        {backHref && (
          <Link href={backHref} aria-label="返回" className="-ml-1 text-xl text-gray-500">
            <LuChevronLeft />
          </Link>
        )}
        <div>
          <h1 className="font-bold text-gray-900">{title}</h1>
          {subtitle && <p className="text-xs text-gray-400">{subtitle}</p>}
        </div>
      </div>
      {children}
    </header>
  );
}
