"use server";

import { auth } from "@/auth";
import { prisma } from "../prisma";

export async function deleteLocation(locationId: string) {
  const session = await auth();
  if (!session) throw new Error("Not authenticated");

  // Use deleteMany to avoid throwing if the record doesn't exist
  const res = await prisma.location.deleteMany({ where: { id: locationId } });
  return { deleted: res.count };
}
