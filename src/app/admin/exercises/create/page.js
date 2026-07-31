"use client";

import ExerciseForm from "@/components/ExerciseForm";

export default function CreateExercisePage() {
  return (
    <div className="py-2">
      <ExerciseForm isEdit={false} />
    </div>
  );
}
