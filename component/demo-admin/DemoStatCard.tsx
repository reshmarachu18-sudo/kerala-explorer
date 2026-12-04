import type { ReactNode } from "react";

export function DemoStatCard({
  label,
  value,
  subtitle,
  icon,
}: {
  label: string;
  value: string | number;
  subtitle: string;
  icon: ReactNode;
}) {
  return (
    <div className="flex h-full flex-col justify-between rounded-2xl border border-[#e5e2d8] bg-white p-6 sm:p-7">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium text-gray-600">{label}</span>
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F8F7F2] text-[#14291c]">
          {icon}
        </span>
      </div>
      <div className="mt-5">
        <p className="font-serif text-[34px] leading-none text-[#14291c] sm:text-[38px]">
          {value}
        </p>
        <p className="mt-2.5 text-sm leading-5 text-[#A27C45]">{subtitle}</p>
      </div>
    </div>
  );
}
