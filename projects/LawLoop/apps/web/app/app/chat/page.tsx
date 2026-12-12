import { ChatView } from "@/components/chat/ChatView";

export default async function NewConversationPage({
  searchParams,
}: {
  searchParams: Promise<{ attach?: string | string[] }>;
}) {
  const { attach } = await searchParams;
  const ids = (Array.isArray(attach) ? attach : attach ? [attach] : []).filter(Boolean).slice(0, 20);
  return <ChatView key={`new-${ids.join(",")}`} initialDocumentIds={ids} />;
}
