import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Inter } from "next/font/google";
import { getOrCreateUser } from "@/lib/auth/get-or-create-user";
import { getWorkspaceHeader } from "@/server/dashboard/data";
import WorkspaceShell from "@/components/dashboard/workspace-shell";
const inter = Inter({ subsets: ["latin"], display: "swap" });
export const metadata: Metadata = {
  title: "Workspace | UrbanNest",
  robots: { index: false, follow: false },
};
export default async function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await getOrCreateUser();
  const header = await getWorkspaceHeader(user.id);
  return (
    <div className={inter.className}>
      <WorkspaceShell header={header}>{children}</WorkspaceShell>
    </div>
  );
}
