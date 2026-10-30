import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/db";
export const runtime = "nodejs";
const cell = (value: string | number) => {
  const text = String(value);
  return (
    '"' +
    (/^[\s]*[=+@\-]/.test(text) ? "'" + text : text).replaceAll('"', '""') +
    '"'
  );
};
export async function GET() {
  const { userId } = await auth();
  const headers = {
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
  };
  if (!userId) return new Response("Unauthorized", { status: 401, headers });
  const stream = new ReadableStream({
    async start(controller) {
      const encoder = new TextEncoder();
      const write = (row: (string | number)[]) =>
        controller.enqueue(encoder.encode(row.map(cell).join(",") + "\r\n"));
      try {
        controller.enqueue(encoder.encode("\uFEFF"));
        write([
          "Property",
          "City",
          "Market",
          "Currency",
          "Price",
          "Status",
          "Photos",
          "Enquiries",
          "Recorded page views",
        ]);
        let cursor: string | undefined;
        while (true) {
          const rows = await db.property.findMany({
            where: { user: { clerkId: userId } },
            orderBy: { id: "asc" },
            take: 250,
            ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
            select: {
              id: true,
              title: true,
              city: true,
              market: true,
              currency: true,
              price: true,
              status: true,
              _count: {
                select: { photos: true, enquiries: true, views: true },
              },
            },
          });
          for (const p of rows)
            write([
              p.title,
              p.city,
              p.market,
              p.currency,
              p.price.toString(),
              p.status,
              p._count.photos,
              p._count.enquiries,
              p._count.views,
            ]);
          if (rows.length < 250) break;
          cursor = rows[rows.length - 1].id;
        }
        controller.close();
      } catch (error) {
        controller.error(error);
      }
    },
  });
  return new Response(stream, {
    headers: {
      ...headers,
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="urbannest-listings.csv"',
    },
  });
}
