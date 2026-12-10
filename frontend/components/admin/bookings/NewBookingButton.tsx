"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/shadcn/button";
import type { BookableTrip } from "./NewBookingSheet";

const NewBookingSheet = dynamic(() => import("./NewBookingSheet").then((m) => m.NewBookingSheet), { ssr: false });

export function NewBookingButton({ trips }: { trips: BookableTrip[] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}><Plus /> New booking</Button>
      {open && <NewBookingSheet trips={trips} open={open} onOpenChange={setOpen} />}
    </>
  );
}
