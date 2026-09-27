export type AvailabilityStatus = "available" | "not_yet_open" | "locked" | "hidden" | "ended";

export interface Availability {
  isAvailable: boolean;
  availabilityStatus: AvailabilityStatus;
  availabilityMessage: string;
  startDate: string | null;
  endDate: string | null;
}

/** Explain Brightspace release windows without treating a missing date as a restriction. */
export function contentAvailability(item: {
  IsHidden?: boolean;
  IsLocked?: boolean;
  StartDate?: string | null;
  EndDate?: string | null;
  ModuleStartDate?: string | null;
  ModuleEndDate?: string | null;
}, now = new Date()): Availability {
  const startDate = item.ModuleStartDate ?? item.StartDate ?? null;
  const endDate = item.ModuleEndDate ?? item.EndDate ?? null;
  let availabilityStatus: AvailabilityStatus = "available";
  let availabilityMessage = "Beschikbaar";
  if (item.IsHidden) {
    availabilityStatus = "hidden";
    availabilityMessage = "Verborgen door docent";
  } else if (item.IsLocked) {
    availabilityStatus = "locked";
    availabilityMessage = "Vergrendeld door docent";
  } else if (startDate && new Date(startDate) > now) {
    availabilityStatus = "not_yet_open";
    availabilityMessage = `Nog niet beschikbaar gesteld door de docent (beschikbaar vanaf ${startDate})`;
  } else if (endDate && new Date(endDate) < now) {
    availabilityStatus = "ended";
    availabilityMessage = `Niet meer beschikbaar (gesloten sinds ${endDate})`;
  }
  return {
    isAvailable: availabilityStatus === "available",
    availabilityStatus,
    availabilityMessage,
    startDate,
    endDate,
  };
}
