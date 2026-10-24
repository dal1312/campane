import { createFileRoute } from "@tanstack/react-router";
import { Temple } from "@/components/temple";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  return <Temple />;
}
