import { AppShell } from "@/components/shell/app-shell";
import { Header } from "@/components/navigation/sidebar";
import { SubmissionForm } from "./submission-form";
import { getShellContext } from "@/lib/server/shell-context";

export const metadata = {
  title: "New Opportunity Submission",
};

export default async function NewSubmissionPage() {
  const { currentUser, ventures } = await getShellContext();

  return (
    <AppShell
      currentUser={currentUser}
      ventures={ventures}
    >
      <div className="flex-1 flex flex-col h-full overflow-hidden bg-[var(--bg-base)]">
        <Header
          title="Submit Opportunity"
          subtitle="Propose a new project, business venture, or technical exploration for Crab collaboration."
        />

        <div className="flex-1 overflow-y-auto p-6">
          <SubmissionForm userRole={currentUser.role} />
        </div>
      </div>
    </AppShell>
  );
}
