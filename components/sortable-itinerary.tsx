"use client";

import { Location } from "@/app/generated/prisma";
import { reorderItinerary } from "@/lib/actions/reorder-itineraty";
import { deleteLocation } from "@/lib/actions/delete-location";
import { DndContext, closestCenter, DragEndEvent, Over } from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useId, useState } from "react";
import { Button } from "./ui/button";
import { Plus, X } from "lucide-react";

interface SortableItineraryProps {
  locations: Location[];
  tripId: string;
}

function SortableItem({ item, onDelete }: { item: Location; onDelete: (id: string) => Promise<void> }) {
  const { attributes, listeners, setNodeRef, transform, transition } =
    useSortable({ id: item.id });

  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className="p-4 border border-purple-200 rounded-md flex justify-between items-center hover:shadow transition-shadow bg-white relative group"
    >
      <div>
        <h4 className="font-medium text-slate-800"> {item.locationTitle}</h4>
        <p className="text-sm text-slate-600 truncate max-w-xs">{`Latitude: ${item.lat}, Longitude: ${item.lng}`}</p>
      </div>

      <button
        onPointerDown={(e) => e.stopPropagation()}
        onClick={async (e) => {
          e.stopPropagation();
          try {
            await onDelete(item.id);
          } catch (err) {
            console.error("delete failed", err);
          }
        }}
        className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity bg-red-100 hover:bg-red-200 rounded p-1"
        aria-label={`Remove ${item.locationTitle}`}
        title={`Remove ${item.locationTitle}`}
      >
        <X className="h-4 w-4 text-red-600" />
      </button>
    </div>
  );
}

function EmptyDayPlaceholder({ day }: { day: number }) {
  const { setNodeRef } = useSortable({ id: `day-${day}-sentinel` });

  return (
    <div
      ref={setNodeRef}
      className="min-h-[60px] border-2 border-dashed border-purple-300 rounded-md p-2 flex items-center justify-center bg-purple-50"
    >
      <p className="text-center text-sm text-purple-400">Drag locations here</p>
    </div>
  );
}

export default function SortableItinerary({
  locations,
  tripId,
}: SortableItineraryProps) {
  const id = useId();
  const [localLocation, setLocalLocation] = useState(locations);
  const [days, setDays] = useState<number[]>(
    Array.from(
      new Set(locations.map((loc) => loc.day).sort((a, b) => a - b))
    )
  );

  const groupedByDay = days.reduce(
    (acc, day) => {
      acc[day] = localLocation
        .filter((loc) => loc.day === day)
        .sort((a, b) => a.order - b.order);
      return acc;
    },
    {} as Record<number, Location[]>
  );

  // Create sortable items including all locations and sentinels for each day
  const allSortableItems = [
    ...localLocation.map((loc) => loc.id),
    ...days.map((day) => `day-${day}-sentinel`),
  ];

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;

    if (!over) return;

    const activeLocation = localLocation.find((loc) => loc.id === active.id);
    if (!activeLocation) return;

    let newLocations = [...localLocation];
    let targetDay = activeLocation.day;

    // Determine target day
    if (over.id.toString().startsWith("day-")) {
      // Dropped on a sentinel/day
      const dayMatch = over.id.toString().match(/day-(\d+)/);
      if (dayMatch) {
        targetDay = parseInt(dayMatch[1]);
      }
    } else {
      // Dropped on another location
      const overLocation = localLocation.find((loc) => loc.id === over.id);
      if (!overLocation) return;
      targetDay = overLocation.day;
    }

    const activeIndex = newLocations.findIndex((loc) => loc.id === active.id);

    // If moving to a different day
    if (activeLocation.day !== targetDay) {
      const [movedItem] = newLocations.splice(activeIndex, 1);
      movedItem.day = targetDay;

      // Add to the end of target day's locations
      newLocations.push(movedItem);
    } else {
      // Same day, reorder if not dropping on sentinel
      if (!over.id.toString().startsWith("day-")) {
        const overIndex = newLocations.findIndex((loc) => loc.id === over.id);
        if (activeIndex !== overIndex) {
          newLocations = arrayMove(newLocations, activeIndex, overIndex);
        }
      }
    }

    // Recalculate order within each day
    const updatedLocations = newLocations.map((loc) => {
      const dayLocations = newLocations.filter((l) => l.day === loc.day);
      const orderIndex = dayLocations.findIndex((l) => l.id === loc.id);
      return { ...loc, order: orderIndex };
    });

    setLocalLocation(updatedLocations);

    // Save to database
    await reorderItinerary(
      tripId,
      updatedLocations.map((item) => ({
        id: item.id,
        day: item.day,
        order: item.order,
      }))
    );
  };

  const addNewDay = () => {
    const maxDay = Math.max(...days, 0);
    setDays([...days, maxDay + 1]);
  };

  return (
    <DndContext
      id={id}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
    >
      <SortableContext
        items={allSortableItems}
        strategy={verticalListSortingStrategy}
      >
        <div className="space-y-6">
          {days.map((day) => (
            <div key={day} className="border-l-4 border-purple-500 pl-4">
              <h3 className="text-lg font-semibold mb-4 text-slate-800">Day {day}</h3>
              <div className="space-y-3">
                {groupedByDay[day] && groupedByDay[day].length > 0 ? (
                  groupedByDay[day].map((item) => (
                    <SortableItem
                      key={item.id}
                      item={item}
                      onDelete={async (id: string) => {
                        const previous = localLocation;
                        // Optimistic UI update: remove immediately
                        const updated = previous.filter((l) => l.id !== id);
                        setLocalLocation(updated);
                        const newDays = Array.from(new Set(updated.map((loc) => loc.day).sort((a, b) => a - b)));
                        setDays(newDays.length ? newDays : [1]);

                        try {
                          const res = await deleteLocation(id);
                          if (!res || res.deleted === 0) {
                            // revert optimistic change if nothing was deleted
                            setLocalLocation(previous);
                            const prevDays = Array.from(new Set(previous.map((loc) => loc.day).sort((a, b) => a - b)));
                            setDays(prevDays.length ? prevDays : [1]);
                            console.error("Delete reported 0 rows deleted for id", id);
                          }
                        } catch (e) {
                          // revert optimistic change on error
                          setLocalLocation(previous);
                          const prevDays = Array.from(new Set(previous.map((loc) => loc.day).sort((a, b) => a - b)));
                          setDays(prevDays.length ? prevDays : [1]);
                          console.error("Failed to delete location", e);
                        }
                      }}
                    />
                  ))
                ) : (
                  <EmptyDayPlaceholder day={day} />
                )}
              </div>
            </div>
          ))}
        </div>
      </SortableContext>
      <Button onClick={addNewDay} variant="outline" className="w-full mt-6">
        <Plus className="mr-2 h-4 w-4" /> Add New Day
      </Button>
    </DndContext>
  );
}
