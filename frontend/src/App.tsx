import { Editor } from "./features/editor/Editor";
import { EditorStrip } from "./features/editor/EditorStrip";
import { Results } from "./features/results/Results";
import { useProblem } from "./store/problem";

export default function App() {
  const editorOpen = useProblem((s) => s.editorOpen);
  const result = useProblem((s) => s.result);
  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:py-10">
      <main className="overflow-hidden rounded-xl border-[7px] border-frame bg-board">
        <header className="flex items-center justify-between border-b border-dashed border-frame px-5 py-3 sm:px-7">
          <p className="text-lg font-bold">
            Pivote <span className="text-blue">/ clase</span>
          </p>
          <p className="hidden text-sm text-soft sm:block">Programación lineal paso a paso</p>
        </header>
        {editorOpen ? <Editor /> : <EditorStrip />}
        {result && !editorOpen && <Results />}
      </main>
    </div>
  );
}
