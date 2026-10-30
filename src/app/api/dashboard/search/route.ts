import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/db";
import { searchWorkspace } from "@/server/dashboard/data";
export const runtime = "nodejs";
export async function GET(request: Request) {
  const headers = { "Cache-Control": "private, no-store" };
  const { userId } = await auth();
  if (!userId)
    return Response.json({ error: "Unauthorized" }, { status: 401, headers });
  const user = await db.user.findUnique({
    where: { clerkId: userId },
    select: { id: true },
  });
  if (!user)
    return Response.json({ error: "Not found" }, { status: 404, headers });
  try {
    return Response.json(
      await searchWorkspace(
        user.id,
        new URL(request.url).searchParams.get("q") ?? "",
      ),
      { headers },
    );
  } catch {
    return Response.json(
      { error: "Search is unavailable. Please retry." },
      { status: 503, headers },
    );
  }
}
