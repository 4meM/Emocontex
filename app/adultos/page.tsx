import { redirect } from "next/navigation";
import Workspace from "../components/workspace";
import { getCurrentUser } from "../lib/auth";
import { ensureSqliteWal } from "../lib/prisma";

export default async function AdultPage() {
  await ensureSqliteWal();
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  return <Workspace initialUser={user} />;
}
