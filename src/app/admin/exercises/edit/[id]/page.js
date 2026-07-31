"use client";

import { use } from "react";
import ExerciseForm from "@/components/ExerciseForm";

export default function EditExercisePage({ params }) {
  // Await promise-based route parameters for Next.js 16 / React 19 compatibility
  const resolvedParams = use(params);
  const id = resolvedParams.id;

  return (
    <div className="py-2">
      <ExerciseForm isEdit={true} exerciseId={id} />
    </div>
  );
}
