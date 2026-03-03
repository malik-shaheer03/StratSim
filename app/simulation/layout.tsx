import DashboardShell from "@/components/layout/DashboardShell";

export default function SimulationLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <DashboardShell>{children}</DashboardShell>;
}
