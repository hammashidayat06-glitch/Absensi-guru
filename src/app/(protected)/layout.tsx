import { AppShell } from "@/components/layout/AppShell";
import { requireAuth } from "@/lib/auth/guards";
import { getNavItemsForRoles } from "@/lib/auth/rbac";

export const dynamic = "force-dynamic";

export default async function ProtectedLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await requireAuth();
  const navItems = getNavItemsForRoles(user.roles);

  return (
    <AppShell user={user} navItems={navItems}>
      {children}
    </AppShell>
  );
}
