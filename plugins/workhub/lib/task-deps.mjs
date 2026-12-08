// The rule for when a `depends_on` predecessor stops holding a task. Shared by
// task-cli.mjs and task-chain.mjs; mirrors `satisfies_dependency` in
// src-tauri/src/tasks.rs and `isDependencySatisfied` in
// src/lib/task-dependencies.ts.

/** `review` (handed over, PR open) or `done`. */
export function satisfiesDependency(status) {
  return status === "review" || status === "done";
}
