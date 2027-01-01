import { createFileRoute } from "@tanstack/react-router";
import { Tavolo } from "@/components/tavolo";

export const Route = createFileRoute("/tavolo")({ component: Tavolo });
