import LiffAuthGuard from "@/components/AuthGuard";
import LiffBottomNav from "@/components/LiffBottomNav";

export default function LiffLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <LiffAuthGuard>
      <div className="relative mx-auto flex min-h-screen max-w-md flex-col bg-gray-50">
        <main className="flex-1 pb-16">{children}</main>
        <LiffBottomNav />
      </div>
    </LiffAuthGuard>
  );
}
