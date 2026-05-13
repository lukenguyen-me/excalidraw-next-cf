import { EditorPage } from "@/components/EditorPage";

export default function DrawingPage({ params }: { params: Promise<{ id: string }> }) {
  return <EditorPage params={params} />;
}

