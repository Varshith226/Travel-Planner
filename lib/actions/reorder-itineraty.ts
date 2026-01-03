"use server";

import { auth } from "@/auth";
import { prisma } from "../prisma";

interface LocationUpdate {
  id: string;
  day: number;
  order: number;
}

export async function reorderItinerary(
  tripId: string,
  newOrder: string[] | LocationUpdate[]
) {
  const session = await auth();
  if (!session) {
    throw new Error("Not authenticated");
  }

  // Handle both old format (string[]) and new format (LocationUpdate[])
  if (Array.isArray(newOrder) && newOrder.length > 0) {
    if (typeof newOrder[0] === "string") {
      // Old format: just location IDs
      await prisma.$transaction(
        (newOrder as string[]).map((locationId: string, key: number) =>
          prisma.location.update({
            where: { id: locationId },
            data: { order: key },
          })
        )
      );
    } else {
      // New format: objects with id, day, and order
      await prisma.$transaction(
        (newOrder as LocationUpdate[]).map((item: LocationUpdate) =>
          prisma.location.update({
            where: { id: item.id },
            data: { day: item.day, order: item.order },
          })
        )
      );
    }
  }
}
