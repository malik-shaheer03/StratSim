import DashboardShell from "@/components/layout/DashboardShell";

export default function LobbyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <DashboardShell>{children}</DashboardShell>;
}
