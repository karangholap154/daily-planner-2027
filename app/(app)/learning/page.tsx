import { Suspense } from "react";
import { io } from "next/cache";
import type { Metadata } from "next";
import { LearningWorkspace } from "@/components/learning/learning-workspace";
import { getLearningData } from "@/lib/dal/learning";

export const metadata: Metadata = {
  title: "Learning",
};

function LearningSkeleton() {
  return (
    <div className="flex flex-col gap-[18px]" aria-busy="true">
      <div className="h-[112px] rounded-[24px] bg-hero/85" />
      <div className="grid grid-cols-1 gap-[18px] min-[640px]:grid-cols-3">
        <div className="h-[120px] rounded-[20px] bg-card" />
        <div className="h-[120px] rounded-[20px] bg-card" />
        <div className="h-[120px] rounded-[20px] bg-card" />
      </div>
      <div className="h-[280px] rounded-[20px] bg-card" />
    </div>
  );
}

async function LearningContent() {
  await io();
  const data = await getLearningData();

  return (
    <LearningWorkspace
      technologies={data.technologies}
      loadError={data.loadError}
    />
  );
}

export default function LearningPage() {
  return (
    <Suspense fallback={<LearningSkeleton />}>
      <LearningContent />
    </Suspense>
  );
}
