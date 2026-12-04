import { requireUser } from "@/lib/auth/guards";

export default async function AppHome() {
  const profile = await requireUser();
  return (
    <div>
      <h1 className="text-3xl font-semibold">Hola, {profile.fullName?.split(" ")[0] ?? "de nuevo"}</h1>
      <p className="mt-2 text-muted-foreground">Tu panel está listo. Los datos aparecerán aquí cuando conectes tus dispositivos.</p>
    </div>
  );
}
