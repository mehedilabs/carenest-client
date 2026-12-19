import type { Metadata } from "next";

import { AiHealthAssistant } from "@/components/ai/ai-health-assistant";
import { AiHealthAssistantRestricted } from "@/components/ai/ai-health-assistant-restricted";
import { normalizeUserRole } from "@/lib/role-routes";
import { requireServerSession } from "@/lib/server-auth";

export const metadata: Metadata = {
  title: "AI Health Assistant | CareNest",
  description:
    "Get preliminary health guidance and discover relevant verified CareNest specialists.",
};

export default async function AiHealthAssistantPage() {
  const session = await requireServerSession();
  const role = normalizeUserRole(session.user.role);

  if (role === "USER") {
    return <AiHealthAssistant />;
  }

  return <AiHealthAssistantRestricted role={role} />;
}
