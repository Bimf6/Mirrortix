import { isRequestAuthenticated } from "@/lib/auth";
import { listTickets } from "@/lib/tickets";
import MirrorTixApp from "@/components/MirrorTixApp";
import PasswordGate from "@/components/PasswordGate";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const authenticated = await isRequestAuthenticated();

  if (!authenticated) {
    return <PasswordGate />;
  }

  const tickets = await listTickets();
  return <MirrorTixApp initialTickets={tickets} />;
}
