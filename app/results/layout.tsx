import DashboardShell from "@/components/layout/DashboardShell";

export default function ResultsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <DashboardShell>{children}</DashboardShell>;
}
