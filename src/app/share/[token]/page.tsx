import { ShareViewerPage } from "@/components/ShareViewerPage";

export default function SharePage({ params }: { params: Promise<{ token: string }> }) {
  return <ShareViewerPage params={params} />;
}

