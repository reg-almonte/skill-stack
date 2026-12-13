import { Skeleton } from "@/components/ui/tabs";

export default function Loading() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <Skeleton className="h-10 w-80" />
        <Skeleton className="h-9 w-72" />
      </div>
      <div className="grid grid-cols-12 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="col-span-12 h-36 md:col-span-6 lg:col-span-4" />
        ))}
      </div>
    </div>
  );
}
