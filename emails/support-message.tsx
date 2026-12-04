import { EmailLayout, H1, P, Box } from "./components/layout";

export default function SupportMessageEmail({ name = "Ana", email = "ana@example.com", topic = "Conexión", message = "No veo mis datos de sueño." }: { name?: string; email?: string; topic?: string; message?: string }) {
  return (
    <EmailLayout preview={`Soporte: ${topic}`}>
      <H1>Nuevo mensaje de soporte</H1>
      <P muted>
        {name} · {email} · {topic}
      </P>
      <Box>
        <P>{message}</P>
      </Box>
    </EmailLayout>
  );
}
