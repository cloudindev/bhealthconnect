import { completeOnboarding } from "@/app/app/onboarding/actions";
import { SubmitButton } from "@/components/auth/form-bits";
import { BiowForm } from "@/components/biow/biow-form";
import { BiowDevice } from "@/components/visuals/biow-device";

/** Paso 4: vincular el biow (opcional). */
export function BiowStep() {
  return (
    <div className="space-y-8">
      <div className="flex items-center gap-6">
        <BiowDevice className="w-20 shrink-0" active />
        <p className="text-sm text-muted-foreground">
          Solo necesitamos el número de serie. Si añades una foto del ticket o factura, lo verificaremos y te avisaremos por email.
        </p>
      </div>
      <BiowForm mode="create" intent="onboarding" submitLabel="Vincular y terminar" />
      <form action={completeOnboarding}>
        <SubmitButton variant="outline">Lo haré más tarde</SubmitButton>
      </form>
    </div>
  );
}
