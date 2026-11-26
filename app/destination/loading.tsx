export default function DestinationLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8F7F2]">
      <div className="flex flex-col items-center gap-4">
        <div className="h-9 w-9 animate-spin rounded-full border-2 border-[#14291c]/20 border-t-[#14291c]" />
        <p className="text-xs font-medium uppercase tracking-[3px] text-[#A27C45]">
          Loading Destinations...
        </p>
      </div>
    </div>
  );
}
