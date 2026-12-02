import { route } from "@/lib/api";
import { repo } from "@/lib/repo";

export const GET = route(async () => Response.json(await repo().stats()));
