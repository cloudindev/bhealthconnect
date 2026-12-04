import { completeOnboarding } from "@/app/app/onboarding/actions";
import { SubmitButton } from "@/components/auth/form-bits";

/** Paso 4. El formulario de vinculación se completa en la fase 7. */
export function BiowStep() {
  return (
    <form action={completeOnboarding}>
      <SubmitButton variant="outline">Lo haré más tarde</SubmitButton>
    </form>
  );
}
