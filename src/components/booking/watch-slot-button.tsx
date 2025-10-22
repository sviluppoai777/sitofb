"use client";

import React from "react";

type Props = {
  userId: string; // current auth uid
  operatorId: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
};

// Deprecated: feature disabilitata. Il componente non renderizza nulla.
export function WatchSlotButton({ userId, operatorId, date, time }: Props) {
  return null;
}
