export default function Loading() {
  return (
    <div className="flex items-center justify-center py-16">
      <div
        className="h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-brand-600"
        role="status"
        aria-label="載入中"
      />
    </div>
  );
}

export function ErrorMessage({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-700">
      {message}
    </div>
  );
}
