import DashboardShell from "@/components/layout/DashboardShell";

export default function HistoryLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <DashboardShell>{children}</DashboardShell>;
}
